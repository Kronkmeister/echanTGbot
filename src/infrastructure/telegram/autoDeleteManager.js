const { AsyncLocalStorage } = require('node:async_hooks');
const { AUTO_DELETE_PROMPT_MS } = require('../../../config/config.js');

function resolveAutoDeleteDelayMs(options = {}) {
    if (options.disableAutoDelete === true) {
        return 0;
    }
    if (Number.isFinite(options.autoDeleteAfterMs)) {
        return Math.max(0, options.autoDeleteAfterMs);
    }
    return AUTO_DELETE_PROMPT_MS;
}

const commandContext = new AsyncLocalStorage();

/** Run `fn` so temporary replies sent inside it also remove the user's command message. */
function runWithCommandMessage(msg, fn) {
    return commandContext.run({ msg, timer: null, deleteAt: 0 }, fn);
}

function deleteLater(bot, chatId, messageId, delayMs) {
    return setTimeout(() => {
        Promise.resolve(bot.deleteMessage(chatId, messageId)).catch(() => {});
    }, delayMs);
}

// The command is removed together with its last temporary reply.
function scheduleCommandDelete(bot, delayMs) {
    const ctx = commandContext.getStore();
    const msg = ctx?.msg;
    if (!msg?.chat?.id || !msg.message_id) {
        return;
    }
    const deleteAt = Date.now() + delayMs;
    if (deleteAt <= ctx.deleteAt) {
        return;
    }
    clearTimeout(ctx.timer);
    ctx.deleteAt = deleteAt;
    ctx.timer = deleteLater(bot, msg.chat.id, msg.message_id, delayMs);
}

function scheduleAutoDelete(bot, chatId, messageId, delayMs, { withCommand = true } = {}) {
    if (!bot || !chatId || !messageId || !delayMs || delayMs <= 0) {
        return;
    }
    deleteLater(bot, chatId, messageId, delayMs);
    if (withCommand) {
        scheduleCommandDelete(bot, delayMs);
    }
}

module.exports = {
    resolveAutoDeleteDelayMs,
    scheduleAutoDelete,
    runWithCommandMessage
};

