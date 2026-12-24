/** 목록에서 고르거나 지운 대화. */
export interface ConversationEventDetail {
  id: string;
}
/** 이름을 바꾼 대화. */
export interface ConversationRenameEventDetail {
  id: string;
  title: string;
}
/** 찾는 글 — 비면 전부. */
export interface ConversationSearchEventDetail {
  search: string;
}
/** 열린 대화가 바뀌었다. 새 대화면 `id` 가 없고, 첫 질문을 하면 생긴다. */
export interface ConversationChangeEventDetail {
  id?: string;
}

declare global {
  interface HTMLElementEventMap {
    'conversation-select': CustomEvent<ConversationEventDetail>;
    'conversation-create': CustomEvent<void>;
    'conversation-rename': CustomEvent<ConversationRenameEventDetail>;
    'conversation-remove': CustomEvent<ConversationEventDetail>;
    'conversation-search': CustomEvent<ConversationSearchEventDetail>;
    'conversation-more': CustomEvent<void>;
    'conversation-reload': CustomEvent<void>;
    'conversation-change': CustomEvent<ConversationChangeEventDetail>;
  }
}
