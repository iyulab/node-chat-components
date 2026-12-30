import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    height: 100%;
    min-height: 0;
    min-width: 0;
  }
  .base {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: 100%;
    overflow: hidden;
    background-color: var(--u-bg-color, #FFFFFF);
  }
  .with-list:not(.narrow) {
    grid-template-columns: var(--conversation-list-width, 288px) minmax(0, 1fr);
  }

  .side {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background-color: var(--u-neutral-100, #F5F5F5);
    border-inline-end: 1px solid var(--u-border-color, #E0E0E0);
  }
  .side[hidden] {
    display: none;
  }
  .narrow .side {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: 0;
  }
  .close {
    align-self: flex-end;
    margin: 8px 8px -8px;
  }
  u-conversation-list {
    flex: 1;
  }

  .main {
    /* 안의 붙박이 칸들이 목록의 덮개 위로 올라오지 않게. */
    isolation: isolate;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    min-width: 0;
    min-height: 0;
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    padding: 14px 28px;
    border-bottom: 1px solid var(--u-border-color, #E0E0E0);
  }
  h1 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 1.15em;
    font-weight: 600;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }
  .title-bar {
    width: min(240px, 100%);
    height: 18px;
  }

  .composer {
    padding: 10px 28px 18px;
  }
  .composer > * {
    max-width: var(--thread-max-width, 864px);
    margin-inline: auto;
  }
  .footnote {
    margin-block-start: 6px;
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.8em);
    text-align: center;
  }

  .hello {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 760px;
    margin: 0 auto;
    padding-top: 48px;
  }
  .hello h2 {
    margin: 0;
    font-size: 1.75em;
    font-weight: 700;
    line-height: 1.3;
  }
  .hello p {
    margin: 0;
    color: var(--u-txt-color-weak, #616161);
    line-height: 1.6;
  }
  .hello ul {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }
  .hello button {
    display: flex;
    flex-direction: column;
    gap: 4px;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 14px 16px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .hello button:hover {
    border-color: var(--u-primary-color-strong, #1565C0);
  }
  .hello b {
    font-weight: 600;
  }
  .hello span {
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.8em);
  }

  .narrow header {
    gap: 6px;
    padding: 8px 12px;
  }
  .narrow .composer {
    padding: 8px 10px 10px;
  }
  .narrow .hello {
    padding-top: 16px;
  }
  .narrow .hello h2 {
    font-size: 1.4em;
  }
  .narrow .hello ul {
    grid-template-columns: minmax(0, 1fr);
  }
`;
