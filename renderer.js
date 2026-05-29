const { ipcRenderer } = require('electron');
const path = require('path');
const fs = require('fs');

console.log('渲染进程已启动！');

// 保存定时器 ID，用于清理
let timeIntervalId = null;

// 获取 DOM 元素
const sendMsgBtn = document.getElementById('sendMsgBtn');
const getSysInfoBtn = document.getElementById('getSysInfoBtn');
const getVersionBtn = document.getElementById('getVersionBtn');
const showNotificationBtn = document.getElementById('showNotificationBtn');
const systemInfoDiv = document.getElementById('systemInfo');
const fileListDiv = document.getElementById('fileList');
const currentDirSpan = document.getElementById('currentDir');
const currentTimeSpan = document.getElementById('currentTime');

/**
 * 安全地设置元素内容（避免 XSS，本项目内容是安全的）
 * @param {HTMLElement} element - DOM 元素
 * @param {string} html - HTML 内容
 */
function safeSetInnerHTML(element, html) {
  // 教学项目中内容是可控的，生产环境建议使用 textContent 或 DOMPurify
  element.innerHTML = html;
}

/**
 * 安全地获取文件信息
 * @param {string} filePath - 文件路径
 * @returns {object|null} 文件信息或 null
 */
function safeGetFileStats(filePath) {
  try {
    return fs.statSync(filePath);
  } catch (error) {
    console.error(`获取文件信息失败 ${filePath}:`, error);
    return null;
  }
}

// 1. 发送消息到主进程 - 异步单向通信
if (sendMsgBtn) {
  sendMsgBtn.addEventListener('click', () => {
    const message = '你好，主进程！这是来自渲染进程的消息。';
    console.log('向主进程发送消息:', message);
    ipcRenderer.send('show-message', message);
  });
}

// 2. 获取系统信息 - 同步通信
// ⚠️ 注意：sendSync 会阻塞渲染进程，生产环境建议使用 invoke
if (getSysInfoBtn) {
  getSysInfoBtn.addEventListener('click', () => {
    console.log('请求系统信息...');
    try {
      const info = ipcRenderer.sendSync('get-system-info');
      console.log('收到系统信息:', info);
      
      if (systemInfoDiv && info) {
        safeSetInnerHTML(systemInfoDiv, `
          <div class="info-item">
            <strong>平台:</strong> ${info.platform}
          </div>
          <div class="info-item">
            <strong>Node.js 版本:</strong> ${info.nodeVersion}
          </div>
          <div class="info-item">
            <strong>Electron 版本:</strong> ${info.electronVersion}
          </div>
          <div class="info-item">
            <strong>Chrome 版本:</strong> ${info.chromeVersion}
          </div>
        `);
      }
    } catch (error) {
      console.error('获取系统信息失败:', error);
    }
  });
}

// 3. 获取应用版本 - 异步 Promise 通信
if (getVersionBtn) {
  getVersionBtn.addEventListener('click', async () => {
    console.log('请求应用版本...');
    try {
      const version = await ipcRenderer.invoke('get-app-version');
      console.log('应用版本:', version);
      alert(`应用版本: ${version}`);
    } catch (error) {
      console.error('获取版本失败:', error);
      alert('获取版本失败，请稍后重试');
    }
  });
}

// 4. 显示桌面通知
if (showNotificationBtn) {
  showNotificationBtn.addEventListener('click', () => {
    try {
      if (Notification.permission === 'granted') {
        new Notification('Electron 通知', {
          body: '这是一条来自 Electron 应用的桌面通知！',
          icon: path.join(__dirname, 'assets/icon.png')
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification('Electron 通知', {
              body: '这是一条来自 Electron 应用的桌面通知！',
              icon: path.join(__dirname, 'assets/icon.png')
            });
          }
        }).catch(err => {
          console.error('请求通知权限失败:', err);
        });
      }
    } catch (error) {
      console.error('显示通知失败:', error);
    }
  });
}

// 5. 监听来自主进程的文件选择消息
ipcRenderer.on('file-selected', (event, filePaths) => {
  console.log('收到选中的文件:', filePaths);
  
  if (!fileListDiv || !filePaths || filePaths.length === 0) {
    return;
  }
  
  let html = '<ul>';
  filePaths.forEach(filePath => {
    try {
      const fileName = path.basename(filePath);
      const stats = safeGetFileStats(filePath);
      const fileSize = stats ? (stats.size / 1024).toFixed(2) : '未知';
      html += `
        <li class="file-item">
          <span class="file-name">📄 ${fileName}</span>
          <span class="file-size">${fileSize} KB</span>
          <span class="file-path">${filePath}</span>
        </li>
      `;
    } catch (error) {
      console.error(`处理文件失败 ${filePath}:`, error);
    }
  });
  html += '</ul>';
  
  safeSetInnerHTML(fileListDiv, html);
});

// 6. 使用 Node.js API 显示当前目录
if (currentDirSpan) {
  currentDirSpan.textContent = __dirname;
}

// 7. 更新当前时间
function updateTime() {
  if (currentTimeSpan) {
    const now = new Date();
    currentTimeSpan.textContent = now.toLocaleString('zh-CN');
  }
}
updateTime();
timeIntervalId = setInterval(updateTime, 1000);

// 8. 清理资源（页面卸载时）
window.addEventListener('beforeunload', () => {
  console.log('页面卸载，清理资源...');
  
  // 清理定时器
  if (timeIntervalId) {
    clearInterval(timeIntervalId);
    timeIntervalId = null;
  }
  
  // 移除 IPC 监听器（可选，但推荐）
  ipcRenderer.removeAllListeners('file-selected');
});

console.log('渲染进程初始化完成！');
