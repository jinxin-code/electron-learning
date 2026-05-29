# Electron 入门教程项目

这是一个专为 Electron 初学者设计的教学项目，包含了 Electron 开发的核心概念和常用功能演示。

## 📋 项目简介

本项目通过一个完整的示例应用，展示了 Electron 开发的基础知识和最佳实践。所有代码都包含详细的中文注释，帮助你理解每一行代码的作用。

## 🚀 快速开始

### 前置要求

确保你的电脑已经安装了：
- [Node.js](https://nodejs.org/) (推荐 LTS 版本)
- npm 或 yarn

### 安装步骤

1. **安装依赖**
   ```bash
   npm install
   ```

2. **运行应用**
   ```bash
   npm start
   ```

3. **开发模式运行（自动打开开发者工具）**
   ```bash
   npm run dev
   ```

## 📁 项目结构

```
electron/
├── main.js          # 主进程文件（包含完整注释）
├── index.html       # 应用页面
├── renderer.js      # 渲染进程文件（包含完整注释）
├── styles.css       # 样式文件
├── package.json     # 项目配置
└── README.md        # 项目说明文档
```

## 🎯 学习要点

### 1. 主进程与渲染进程

**主进程 (main.js)**
- 负责创建和管理 BrowserWindow 实例
- 处理应用生命周期（app 事件）
- 管理原生菜单、对话框等
- 可以使用所有 Node.js API

**渲染进程 (renderer.js + index.html)**
- 负责显示用户界面
- 运行在 Chromium 环境中
- 可以使用 Web API 和部分 Node.js API

### 2. 进程间通信 (IPC)

本项目演示了三种 IPC 通信方式：

#### 异步单向通信 (Renderer → Main)
```javascript
// 渲染进程发送
ipcRenderer.send('channel-name', data);

// 主进程接收
ipcMain.on('channel-name', (event, data) => {
  // 处理数据
});
```

#### 同步通信 (Renderer → Main → Renderer)
```javascript
// 渲染进程发送并等待返回
const result = ipcRenderer.sendSync('channel-name', data);

// 主进程接收并返回
ipcMain.on('channel-name', (event) => {
  event.returnValue = result;
});
```

#### 异步 Promise 通信 (Renderer → Main → Renderer)
```javascript
// 渲染进程发送
const result = await ipcRenderer.invoke('channel-name', data);

// 主进程处理
ipcMain.handle('channel-name', async (event, data) => {
  return result;
});
```

#### Main → Renderer 通信
```javascript
// 主进程发送
mainWindow.webContents.send('channel-name', data);

// 渲染进程接收
ipcRenderer.on('channel-name', (event, data) => {
  // 处理数据
});
```

### 3. 应用菜单

使用 `Menu` 和 `MenuItem` 模块创建自定义菜单，支持：
- 键盘快捷键 (accelerator)
- 子菜单
- 分隔线
- 平台特定菜单（macOS 特殊处理）

### 4. 文件对话框

使用 `dialog` 模块打开文件选择对话框，支持：
- 单文件/多文件选择
- 文件类型过滤
- 目录选择

### 5. 使用 Node.js API

在渲染进程中可以直接使用 Node.js 模块，例如：
- `fs` - 文件系统操作
- `path` - 路径处理
- `os` - 操作系统信息
- 等等...

## 💡 代码学习路径

1. **首先阅读 main.js**
   - 了解主进程的基本结构
   - 学习如何创建窗口
   - 理解 IPC 主进程端的处理

2. **然后阅读 index.html**
   - 了解应用的 UI 结构
   - 查看页面元素

3. **最后阅读 renderer.js**
   - 学习渲染进程的代码
   - 理解 IPC 渲染进程端的使用
   - 了解如何结合 Node.js API

## 📚 核心概念详解

### BrowserWindow

创建应用窗口的主要类，常用配置：
- `width` / `height` - 窗口尺寸
- `webPreferences` - 网页偏好设置
- `title` - 窗口标题
- `icon` - 窗口图标

### app 模块

控制应用生命周期的模块，重要事件：
- `ready` - 应用初始化完成
- `window-all-closed` - 所有窗口关闭
- `activate` - 应用被激活（macOS）

### 🔒 安全最佳实践（必读）

#### ⚠️ 当前配置说明
本项目为了教学方便，使用了以下配置（仅适用于学习）：
```javascript
// main.js
webPreferences: {
  nodeIntegration: true,        // ❌ 生产环境禁用
  contextIsolation: false,      // ❌ 生产环境必须启用
  preload: path.join(__dirname, 'preload.js')
}
```

#### ✅ 生产环境推荐配置

```javascript
// main.js - 生产环境安全配置
webPreferences: {
  nodeIntegration: false,       // ✅ 禁用 Node.js 集成
  contextIsolation: true,       // ✅ 启用上下文隔离
  preload: path.join(__dirname, 'preload.js')  // ✅ 使用预加载脚本
}
```

#### 🔐 为什么需要这些配置？

1. **contextIsolation**
   - 隔离渲染进程和预加载脚本的上下文
   - 防止恶意网站访问 Electron API
   - 即使 XSS 攻击成功，也无法直接访问 Node.js

2. **nodeIntegration**
   - 完全禁用渲染进程中的 Node.js 访问
   - 所有需要 Node.js 的操作都通过 preload 暴露

3. **preload.js + contextBridge**
   - 安全地暴露有限的 API 给渲染进程
   - 参数验证和类型检查
   - 防止直接暴露 ipcRenderer

#### 📝 生产环境代码示例

**preload.js（安全版本）**
```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // 只暴露必要的功能，不暴露完整的 ipcRenderer
  sendMessage: (msg) => {
    if (typeof msg !== 'string') throw new Error('消息必须是字符串');
    ipcRenderer.send('show-message', msg);
  },
  
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // 监听器模式，返回取消订阅函数
  onFileSelected: (callback) => {
    const wrapper = (_event, files) => callback(files);
    ipcRenderer.on('file-selected', wrapper);
    return () => ipcRenderer.removeListener('file-selected', wrapper);
  }
});
```

**renderer.js（使用安全 API）**
```javascript
// 不再直接 require 'electron'
// 使用 window.electronAPI

document.getElementById('btn').addEventListener('click', () => {
  window.electronAPI.sendMessage('Hello from renderer!');
});
```

#### 🛡️ 其他安全建议

1. **验证所有 IPC 消息**
   - 检查参数类型和值
   - 不要信任来自渲染进程的任何数据

2. **使用 Content Security Policy (CSP)**
   - 在 HTML 中添加 CSP meta 标签
   - 限制脚本来源和资源加载

3. **避免使用 `eval()` 和 `innerHTML`**
   - 使用 `textContent` 代替 `innerHTML`
   - 如果必须用，确保内容 100% 可信

4. **保持 Electron 更新**
   - 及时更新到最新版本
   - 关注安全公告

更多信息请参考：[Electron 安全文档](https://www.electronjs.org/docs/latest/tutorial/security)

## 🔧 常用命令

| 命令 | 说明 |
|------|------|
| `npm install` | 安装项目依赖 |
| `npm start` | 启动应用 |
| `npm run dev` | 开发模式启动（带开发者工具） |

## 📖 扩展学习

- [Electron 官方文档](https://www.electronjs.org/docs)
- [Electron API 参考](https://www.electronjs.org/docs/api)
- [Electron 示例仓库](https://github.com/electron/electron-api-demos)

## 🎉 下一步

完成本教程后，你可以尝试：
1. 添加更多功能（如系统托盘、通知等）
2. 学习如何打包应用
3. 尝试使用 Electron 框架（如 Electron Forge、electron-builder）
4. 探索更多 Electron API

## 📝 许可证

MIT License - 可自由使用和修改

---

**祝你学习愉快！** 🚀
