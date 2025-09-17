document.getElementById('openTabWebsite').addEventListener('click', function() {
    chrome.tabs.create({ url: 'https://deepseek-ai.online/zh/chat-exporter/support' });
});

function localizeHtmlPage() {
  const elements = document.querySelectorAll('[data-i18n]');
  elements.forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.innerText = chrome.i18n.getMessage(key);
  });
}
document.addEventListener('DOMContentLoaded', localizeHtmlPage);