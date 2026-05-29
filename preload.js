const { contextBridge, ipcRenderer } = require('electron');

/**
 * ============================================
 * Electron 预加载脚本 - 生产环境安全配置
 * ============================================
 * 
 * ⚠️ 使用说明：
 * 1. 在 main.js 中设置：contextIsolation: true, nodeIntegration: false
 * 2. 本脚本在隔离环境中运行，通过 contextBridge 安全暴露 API
 * 3. 不要直接暴露 ipcRenderer，只暴露必要的功能
 * 
 * 参考：https://www.electronjs.org/docs/latest/tutorial/context-isolation
 */

// 验证是否在正确的环境中运行
if (!process.contextIsolated) {
  console.warn('⚠️ contextIsolation 未启用，这是不安全的配置！');
}

// 暴露给渲染进程的安全 API
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * 发送消息到主进程
   * @param {string} message - 消息内容
   */
  sendMessage: (message) => {
    if (typeof message !== 'string') {
      console.error('消息必须是字符串类型');
      return;
    }
    ipcRenderer.send('show-message', message);
  },

  /**
   * 获取系统信息（异步版本，推荐使用）
   * @returns {Promise<object>} 系统信息
   */
  getSystemInfo: async () => {
    // ⚠️ 注意：这里我们假设主进程有对应的 handle
    // 实际项目中应该用 invoke 替代 sendSync
    return ipcRenderer.sendSync('get-system-info');
  },

  /**
   * 获取应用版本
   * @returns {Promise<string>} 版本号
   */
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  /**
   * 监听文件选择事件
   * @param {Function} callback - 回调函数
   * @returns {Function} 取消监听的函数
   */
  onFileSelected: (callback) => {
    if (typeof callback !== 'function') {
      console.error('回调必须是函数');
      return () => {};
    }
    
    const subscription = (event, filePaths) => callback(filePaths);
    ipcRenderer.on('file-selected', subscription);
    
    // 返回取消订阅的函数，防止内存泄漏
    return () => {
      ipcRenderer.removeListener('file-selected', subscription);
    };
  },

  /**
   * 移除所有监听器（用于清理）
   */
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});

// 安全提示
console.log('✅ preload.js 已加载，安全 API 已暴露');
console.log('📚 生产环境建议：contextIsolation: true, nodeIntegration: false');
