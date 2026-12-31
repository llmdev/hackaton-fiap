import type { ChatNotice, ChatNotices } from '../../application/chat/ports/chat-notices.ts';

/** Guarda os avisos do chat para o teste conferir. */
export class RecordingChatNotices implements ChatNotices {
  readonly notices: ChatNotice[] = [];

  async notify(notice: ChatNotice): Promise<void> {
    this.notices.push(notice);
  }
}
