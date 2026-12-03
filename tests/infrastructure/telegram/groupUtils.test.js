import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const configPath = require.resolve('../../../config/config.js');
require.cache[configPath] = {
    id: configPath, filename: configPath, loaded: true,
    exports: { TARGET_USER_IDS: ['42', '77'] },
};
const { isGroupWithAlitayin } = require('../../../src/infrastructure/telegram/groupUtils.js');

function makeBot(statuses) {
    return {
        getMe: vi.fn(async () => ({ id: 1 })),
        getChatMember: vi.fn(async (chatId, userId) => ({ status: statuses[userId] || 'left' })),
    };
}

describe('isGroupWithAlitayin', () => {
    it('passes when only an extra target account is in the group', async () => {
        const bot = makeBot({ 1: 'administrator', 77: 'member' });
        expect(await isGroupWithAlitayin(-100, bot)).toBe(true);
    });

    it('fails when no target account is in the group', async () => {
        const bot = makeBot({ 1: 'administrator', 42: 'left', 77: 'kicked' });
        expect(await isGroupWithAlitayin(-100, bot)).toBe(false);
    });

    it('fails when the bot is not admin', async () => {
        const bot = makeBot({ 1: 'member', 42: 'member' });
        expect(await isGroupWithAlitayin(-100, bot)).toBe(false);
    });
});
