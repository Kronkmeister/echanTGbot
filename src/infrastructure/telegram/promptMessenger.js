const { resolveAutoDeleteDelayMs, scheduleAutoDelete } = require('./autoDeleteManager.js');

function sanitizeOptions(options = {}) {
    if (!options || typeof options !== 'object') {
        return {};
    }
    const { autoDeleteAfterMs, disableAutoDelete, keepCommand, ...rest } = options;
    return rest;
}

function shouldKeepMessage(chatId, options) {
    if (options?.disableAutoDelete === true) {
        return true;
    }
    // An explicit delay wins over the private-chat / inline-keyboard defaults.
    if (Number.isFinite(options?.autoDeleteAfterMs)) {
        return false;
    }
    // Telegram private chat IDs are positive; groups/channels are negative.
    if (Number(chatId) > 0) {
        return true;
    }
    const keyboard = options?.reply_markup?.inline_keyboard;
    return Array.isArray(keyboard) && keyboard.length > 0;
}

async function sendPromptMessage(bot, chatId, text, options = {}) {
    const delayMs = shouldKeepMessage(chatId, options) ? 0 : resolveAutoDeleteDelayMs(options);
    const safeOptions = sanitizeOptions(options);
    const message = await bot.sendMessage(chatId, text, safeOptions);
    if (message && message.message_id) {
        scheduleAutoDelete(bot, chatId, message.message_id, delayMs, { withCommand: options?.keepCommand !== true });
    }
    return message;
}

module.exports = {
    sendPromptMessage
};

