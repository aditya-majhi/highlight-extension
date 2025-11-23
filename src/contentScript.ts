import './styles/content.css';

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SHOW_CONFIRMATION') {
        showConfirmation(message.data.message, message.data.success);
    }
});

function showConfirmation(message: string, success: boolean) {
    const confirmation = document.createElement('div');
    confirmation.className = 'highlight-save-confirmation';
    confirmation.textContent = message;
    confirmation.style.position = 'fixed';
    confirmation.style.top = '20px';
    confirmation.style.right = '20px';
    confirmation.style.zIndex = '2147483647';
    confirmation.style.backgroundColor = success ? '#34a853' : '#ea4335';
    confirmation.style.color = 'white';
    confirmation.style.padding = '12px 20px';
    confirmation.style.borderRadius = '8px';
    confirmation.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    confirmation.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    confirmation.style.fontSize = '14px';
    confirmation.style.fontWeight = '600';

    document.body.appendChild(confirmation);

    setTimeout(() => {
        confirmation.style.opacity = '0';
        confirmation.style.transition = 'opacity 0.3s ease';
        setTimeout(() => {
            confirmation.remove();
        }, 300);
    }, 2000);
}