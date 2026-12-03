const { TARGET_USER_IDS } = require('../../../config/config.js');

async function isGroupWithAlitayin(chatId, bot) {
    try {
        // Check bot admin first
        const botInfo = await bot.getMe();
        const botMember = await bot.getChatMember(chatId, botInfo.id);
        const isBotAdmin = ['creator', 'administrator'].includes(botMember.status);
        
        if (!isBotAdmin) {
            console.log(`Bot is not admin in chat ${chatId}, skipping member check`);
            return false;
        }
        
        // Any one target account in the group is enough
        for (const userId of TARGET_USER_IDS) {
            try {
                const member = await bot.getChatMember(chatId, userId);
                if (member.status !== 'left' && member.status !== 'kicked') {
                    return true;
                }
            } catch (error) {
                if (error.message.includes('CHAT_ADMIN_REQUIRED')) {
                    throw error;
                }
                console.error(`Error checking member ${userId}: ${error}`);
            }
        }
        return false;
    } catch (error) {
        if (error.message.includes('CHAT_ADMIN_REQUIRED')) {
            console.log(`Bot needs admin rights in chat ${chatId} to check members`);
            return false;
        }
        console.error(`Error checking member status: ${error}`);
        return false;
    }
}

module.exports = {
    isGroupWithAlitayin,
};
