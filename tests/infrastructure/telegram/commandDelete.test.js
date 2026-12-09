import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';

// Load via CJS so both modules share one autoDeleteManager instance.
const require = createRequire(import.meta.url);
const { sendPromptMessage } = require('../../../src/infrastructure/telegram/promptMessenger.js');
const { runWithCommandMessage } = require('../../../src/infrastructure/telegram/autoDeleteManager.js');

describe('command message deletion', () => {
  let bot;
  beforeEach(() => {
    vi.useFakeTimers();
    bot = {
      sendMessage: vi.fn().mockResolvedValue({ message_id: 50 }),
      deleteMessage: vi.fn().mockResolvedValue(true),
    };
  });
  afterEach(() => vi.useRealTimers());

  const cmd = { chat: { id: -100 }, message_id: 7 };

  it('deletes the command together with a temporary reply', async () => {
    await runWithCommandMessage(cmd, () => sendPromptMessage(bot, -100, 'hi'));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(bot.deleteMessage).toHaveBeenCalledWith(-100, 50);
    expect(bot.deleteMessage).toHaveBeenCalledWith(-100, 7);
  });

  it('keeps the command when the reply is kept', async () => {
    await runWithCommandMessage(cmd, () => sendPromptMessage(bot, -100, 'hi', { disableAutoDelete: true }));
    await vi.advanceTimersByTimeAsync(600_000);
    expect(bot.deleteMessage).not.toHaveBeenCalled();
  });

  it('deletes the command with the last temporary reply', async () => {
    await runWithCommandMessage(cmd, async () => {
      await sendPromptMessage(bot, -100, 'a');
      await sendPromptMessage(bot, -100, 'b', { autoDeleteAfterMs: 120_000 });
    });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(bot.deleteMessage).not.toHaveBeenCalledWith(-100, 7);
    await vi.advanceTimersByTimeAsync(90_000);
    expect(bot.deleteMessage).toHaveBeenCalledWith(-100, 7);
  });
});
