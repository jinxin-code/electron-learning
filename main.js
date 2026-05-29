const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');

// 保存主窗口的全局引用，防止被垃圾回收
let mainWindow;

/**
 * 检查主窗口是否可用
 * @returns {boolean} 窗口是否可用
 */
function isMainWindowAvailable() {
  return mainWindow !== null && !mainWindow.isDestroyed();
}

// 创建主窗口函数
function createWindow() {
  // 创建浏览器窗口实例
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      // ⚠️ 安全提示：以下配置仅用于教学项目
      // 生产环境请设置为：nodeIntegration: false, contextIsolation: true
      // 并通过 preload.js 和 contextBridge 安全暴露 API
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'Electron 入门教程',
    icon: path.join(__dirname, 'assets/icon.png'),
    show: false  // 先隐藏，等准备好再显示
  });

  // 窗口准备好后显示
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // 加载应用的 index.html
  mainWindow.loadFile('index.html').catch(err => {
    console.error('加载页面失败:', err);
  });

  // 开发环境下自动打开 DevTools
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  // 当窗口被关闭时触发
  mainWindow.on('closed', () => {
    // 取消引用窗口对象，如果你的应用支持多窗口的话，
    // 通常会把多个窗口对象存放在一个数组里面，
    // 与此同时，你应该删除相应的元素。
    mainWindow = null;
  });
}

// 创建应用菜单
function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开文件',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (!isMainWindowAvailable()) {
              console.warn('主窗口不可用');
              return;
            }
            try {
              // 显示文件选择对话框
              const { filePaths } = await dialog.showOpenDialog(mainWindow, {
                properties: ['openFile', 'multiSelections'],
                filters: [
                  { name: 'Images', extensions: ['jpg', 'png', 'gif'] },
                  { name: 'All Files', extensions: ['*'] }
                ]
              });
              // 将选中的文件路径发送给渲染进程
              if (filePaths && filePaths.length > 0) {
                mainWindow.webContents.send('file-selected', filePaths);
              }
            } catch (error) {
              console.error('打开文件对话框失败:', error);
            }
          }
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '视图',
      submenu: [
        {
          label: '重新加载',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (isMainWindowAvailable()) {
              mainWindow.webContents.reload();
            }
          }
        },
        {
          label: '开发者工具',
          accelerator: 'F12',
          click: () => {
            if (isMainWindowAvailable()) {
              mainWindow.webContents.toggleDevTools();
            }
          }
        },
        { type: 'separator' },
        {
          label: '放大',
          accelerator: 'CmdOrCtrl+Plus',
          click: () => {
            if (isMainWindowAvailable()) {
              mainWindow.webContents.zoomLevel += 0.5;
            }
          }
        },
        {
          label: '缩小',
          accelerator: 'CmdOrCtrl+-',
          click: () => {
            if (isMainWindowAvailable()) {
              mainWindow.webContents.zoomLevel -= 0.5;
            }
          }
        },
        {
          label: '重置缩放',
          accelerator: 'CmdOrCtrl+0',
          click: () => {
            if (isMainWindowAvailable()) {
              mainWindow.webContents.zoomLevel = 0;
            }
          }
        }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            if (!isMainWindowAvailable()) return;
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '关于',
              message: 'Electron 入门教程',
              detail: '这是一个用于学习 Electron 的示例项目\n版本: 1.0.0'
            }).catch(err => {
              console.error('显示关于对话框失败:', err);
            });
          }
        }
      ]
    }
  ];

  // macOS 系统需要特殊处理第一个菜单项
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideothers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    });
  }

  // 设置应用菜单
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Electron 完成初始化并准备创建浏览器窗口时触发此事件
// 部分 API 在 ready 事件触发后才能使用
app.whenReady().then(() => {
  createWindow();
  createMenu();

  // macOS 特有：当应用被激活时，如果没有其他窗口打开，则创建新窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 监听来自渲染进程的消息
ipcMain.on('show-message', (event, message) => {
  if (!isMainWindowAvailable()) return;
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: '消息',
    message: message
  }).catch(err => {
    console.error('显示消息对话框失败:', err);
  });
});

// 处理同步消息
ipcMain.on('get-system-info', (event) => {
  const info = {
    platform: process.platform,
    nodeVersion: process.versions.node,
    electronVersion: process.versions.electron,
    chromeVersion: process.versions.chrome
  };
  event.returnValue = info;
});

// 处理异步消息
ipcMain.handle('get-app-version', async () => {
  return app.getVersion();
});

// 当所有窗口都关闭时退出应用
app.on('window-all-closed', () => {
  // 在 macOS 上，除非用户用 Cmd + Q 确定地退出，
  // 否则绝大部分应用及其菜单栏会保持激活。
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
