// content.js
$(document).ready(function () {

  // 只在 DeepSeek 网站上添加导出按钮
  if (window.location.hostname === 'chat.deepseek.com' ||
    window.location.hostname === 'deepseek.com') {
    // 如果元素存在且按钮还没有添加，则添加导出按钮
    if (!document.querySelector('.export-button')) {
      addExportButton();
    }
  }
});

// 页面加载完成后开始检查
document.addEventListener('DOMContentLoaded', function () {
  // 检查是否在正确的域名下
  if (window.location.hostname === 'chat.deepseek.com' ||
    window.location.hostname === 'deepseek.com') {
    // 开始等待聊天元素加载
    waitForChatElements();

    // 监听DOM变化，处理动态加载的内容
    const observer = new MutationObserver(function (mutations) {
      if (!document.querySelector('.export-button')) {
        waitForChatElements();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
});

function addExportButton() {
  const button = $(`
    <div class="export-button">
      <span class="export-icon">↓</span>
      <span class="export-text">${chrome.i18n.getMessage("export_btn")}</span>
    </div>
  `);

  const menu = $(`
    <div class="export-menu">
      <div class="export-option" data-format="pdf">
        <span class="export-option-icon">📄</span>
        ${chrome.i18n.getMessage("export_to_pdf")}
      </div>
      <div class="export-option" data-format="html">
        <span class="export-option-icon">🌐</span>
        ${chrome.i18n.getMessage("export_to_html")}
      </div>
      <div class="export-option" data-format="markdown">
        <span class="export-option-icon">📝</span>
        ${chrome.i18n.getMessage("export_to_markdown")}
      </div>
      <div class="export-option" data-format="json">
        <span class="export-option-icon">{ }</span>
        ${chrome.i18n.getMessage("export_to_json")}
      </div>
      <div class="export-option" data-format="txt">
        <span class="export-option-icon">📃</span>
        ${chrome.i18n.getMessage("export_to_txt")}
      </div>
      <div class="export-option" data-format="word">
        <span class="export-option-icon">📎</span>
        ${chrome.i18n.getMessage("export_to_word")}
      </div>
    </div>
  `);

  $('body').append(button).append(menu);

  // 当用户开始导出时显示加载状态
  function showExporting(format) {
    button.html(`
      <span class="export-icon">⭕</span>
      <span class="export-text">${chrome.i18n.getMessage("export_progress")}...</span>
    `);
    button.css('pointer-events', 'none');
  }

  // 导出完成后恢复按钮状态
  function resetButton() {
    button.html(`
      <span class="export-icon">↓</span>
      <span class="export-text">${chrome.i18n.getMessage("export_btn")}</span>
    `);
    button.css('pointer-events', 'auto');
  }

  // 点击按钮显示/隐藏菜单
  button.click(function (e) {
    e.stopPropagation();
    menu.toggleClass('show');
  });

  // 点击其他地方关闭菜单
  $(document).click(function () {
    menu.removeClass('show');
  });

  // 处理导出选项点击
  $('.export-option').click(function () {
    const format = $(this).data('format');
    menu.removeClass('show');
    showExporting(format);

    // 使用 setTimeout 模拟导出过程
    setTimeout(() => {
      exportChat(format);
      resetButton();
    }, 100);
  });
}


function exportChat(format) {
  // 获取聊天内容
  const chatContent = getChatContent();
  const contentName = getChatContentName();

  switch (format) {
    case 'pdf':
      exportAsPDF(chatContent, contentName);
      break;
    case 'html':
      exportAsHTML(chatContent, contentName);
      break;
    case 'markdown':
      exportAsMarkdown(chatContent, contentName);
      break;
    case 'json':
      exportAsJSON(chatContent, contentName);
      break;
    case 'txt':
      exportAsText(chatContent, contentName);
      break;
    case 'word':
      exportAsWord(chatContent, contentName);
      break;
  }
}

function getChatContent() {
  const messages = [];
  // 尝试多个可能的选择器来匹配消息元素
  const messageElements = document.querySelectorAll('.fbb737a4, .f9bf7997, ._4f9bf79');

  messageElements.forEach(element => {
    const role = element.classList.contains('fbb737a4') ? 'user' : 'assistant';

    let content = '';
    if (role === 'user') {
      // 尝试多个可能的选择器来获取消息内容
      const contentElement = element.querySelector('.fbb737a4');
      content = contentElement ? contentElement.textContent : element.textContent;
    } else {
      // 获取父 div
      const parentDiv = element.querySelector('.ds-message');

      // 获取第一个和第二个子 div
      const fristDiv = parentDiv.children[0];
      const secondDiv = parentDiv.children[1];

      // const thinkElement = element.querySelector('._7d763a7');
      const thinkElement = fristDiv.querySelector('._48edb25');
      if (thinkElement) {
        // 保存原始的HTML内容
        content += "<p>思考：</p><blockquote>" + thinkElement.innerHTML + "</blockquote><br/>";
      }

      // const contentElement = element.querySelector('.ds-markdown');
      if (secondDiv) {
        // 保存原始的HTML内容
        content += secondDiv.innerHTML;
      }

      // 处理代码块：将pre标签内的内容转换为markdown格式
      content = content.replace(/<pre.*?><code.*?>([\s\S]*?)<\/code><\/pre>/g, (_, code) => {
        return '\n```\n' + code.replace(/&lt;/g, '<').replace(/&gt;/g, '>') + '\n```\n';
      });
      // 处理行内代码
      content = content.replace(/<code.*?>(.*?)<\/code>/g, '`$1`');
    }


    messages.push({ role, content: content.trim() });
  });

  return messages;
}

async function exportAsPDF(content, contentName) {
  // 创建一个临时的 HTML 容器
  const container = document.createElement('div');
  container.innerHTML = formatContentAsHTML(content);

  // 将容器添加到文档中，但不可见
  document.body.appendChild(container);

  // 配置 html2pdf 选项
  const opt = {
    margin: [0.5, 0.75, 0.5, 0.75],
    filename: `${contentName}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 1 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };

  try {
    // 执行导出
    await html2pdf().set(opt).from(container).save();
  } catch (error) {
    console.error('PDF导出失败:', error);
    alert(chrome.i18n.getMessage("export_pdf_error"));
  } finally {
    // 清理临时容器
    document.body.removeChild(container);
  }
}

function exportAsHTML(content, contentName) {
  const html = formatContentAsHTML(content);
  downloadFile(html, `${contentName}.html`, 'text/html');
}

function exportAsJSON(content, contentName) {
  // 格式化 content 中每个消息，移除 HTML 标签和样式
  const formattedContent = content.map(msg => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(msg.content, 'text/html');
    const strippedContent = doc.body.textContent || doc.body.innerText; // 提取纯文本内容
    return { ...msg, content: strippedContent }; // 返回格式化后的消息
  });

  const json = JSON.stringify(formattedContent, null, 2); // 格式化 JSON 输出
  downloadFile(json, `${contentName}.json`, 'application/json');
}

function exportAsText(content, contentName) {
  const text = content.map(msg => {
    // 使用 DOMParser 解析 HTML 并提取纯文本
    const parser = new DOMParser();
    const doc = parser.parseFromString(msg.content, 'text/html');
    const strippedContent = doc.body.textContent || doc.body.innerText; // 提取纯文本内容

    return `${msg.role}: ${strippedContent}`;
  }).join('\n\n');
  
  downloadFile(text, `${contentName}.txt`, 'text/plain');
}

function exportAsMarkdown(content, contentName) {
  const markdown = content.map(msg => {
    // 保持原始格式
    return `### ${msg.role === 'user' ? chrome.i18n.getMessage("export_user") : 'DeepSeek AI'}\n\n${msg.content}\n\n`;
  }).join('---\n\n');

  downloadFile(markdown, `${contentName}.md`, 'text/markdown');
}

function exportAsWord(content, contentName) {
  // 格式化内容为适合 Word 的 HTML 格式
  const html = formatContentAsHTML(content);

  // 为了避免样式错乱，嵌入一些基本的样式和格式
  const wordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
      <head>
        <style>
          body { font-family: Calibri, sans-serif; font-size: 12pt; margin: 20px; }
          p { margin: 0; padding: 0; }
          .role { font-weight: bold; }
        </style>
      </head>
      <body>
        <div>${html}</div>
      </body>
    </html>
  `;

  // 创建 Blob 对象以供下载
  const blob = new Blob([wordHtml], { type: 'application/msword' });
  downloadFile(blob, `${contentName}.doc`, 'application/msword');
}

function formatContentAsHTML(content) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>DeepSeek Chat Export</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          line-height: 1.6;
        }
        .message {
          margin-bottom: 20px;
          padding: 15px;
          border-radius: 8px;
        }
        .user {
          background-color: #f5f5f5;
          border-left: 4px solid #4a90e2;
        }
        .assistant {
          background-color: #f8f9fa;
          border-left: 4px solid #6c757d;
        }
        .role {
          font-weight: bold;
          margin-bottom: 8px;
          color: #333;
        }
        .content {
          white-space: pre-wrap;
          color: #2c3e50;
        }
        pre {
          background-color: #f8f9fa;
          padding: 10px;
          border-radius: 4px;
          overflow-x: auto;
        }
        code {
          font-family: 'Courier New', Courier, monospace;
        }
      </style>
    </head>
    <body>
      ${content.map(msg => `
        <div class="message ${msg.role}">
          <div class="role">${msg.role === 'user' ? chrome.i18n.getMessage("export_user") : 'DeepSeek AI'}</div>
          <div class="content">${formatMessageContent(msg.content)}</div>
        </div>
      `).join('')}
    </body>
    </html>
  `;
}

// 添加消息内容格式化函数
function formatMessageContent(content) {
  // 使用marked解析Markdown内容
  marked.setOptions({
    highlight: function (code, lang) {
      return hljs.highlightAuto(code).value;
    },
    breaks: true,
    gfm: true
  });

  try {
    // 先处理可能的HTML实体
    content = content
      .replace(/&gt;/g, '>')
      .replace(/&lt;/g, '<')
      .replace(/&amp;/g, '&');

    // 使用marked解析Markdown
    return marked(content);
  } catch (error) {
    console.error('Markdown解析错误:', error);
    return content;
  }
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getChatContentName() {
  let content = "";
  
  // 先尝试获取 d8ed659a 的内容
  const primaryElement = document.querySelector('.d8ed659a');
  if (primaryElement) {
    content = primaryElement.innerText.trim();
  }

  // 如果 d8ed659a 没有内容，再尝试获取 b64fb9ae 的内容
  if (!content) {
    const fallbackElement = document.querySelector('.b64fb9ae');
    if (fallbackElement) {
      content = fallbackElement.innerText.trim();
    }
  }

  // 如果仍然没有内容，使用默认值
  if (!content) {
    content = "DeepSeek-Chat-Exporter";
  } else {
    content = `DeepSeek-${content}`;
  }

  return content;
}

