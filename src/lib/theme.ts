export const THEME_STORAGE_KEY = 'snakekonginverse-theme';

/**
 * 在 <head> 内同步执行，首帧绘制前按已保存选择或系统偏好设置 data-theme，避免深色用户看到浅色闪烁。
 * 主题挂在 <html> 上，客户端导航不会重置，因此只需在初始文档执行一次。
 */
export const themeScript = `(function(){try{var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()`;
