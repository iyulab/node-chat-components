import { html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

import { compareText } from "@iyulab/components/utilities/collation";
import "@iyulab/components/icon";
import "@iyulab/components/button";
import "@iyulab/components/skeleton";
// 부수효과 import — 이 모듈이 그리는 `<u-input>` 을 등록한다(타입만 가져오면 빌드가 import 를 지워 등록되지 않는다).
import "@iyulab/components/input";
import type { UInput } from "@iyulab/components/input";
import { UDataElement } from "../UDataElement.js";
import "../../utilities/icons.js";
import { styles } from "./UTableBlock.styles.js";
import { messages } from "../../utilities/messages.js";
import { WordHighlighter } from "../../utilities/wordHighlight.js";
import { wordHighlightStyles } from "../../utilities/wordHighlight.styles.js";
import { LinkActivationController } from "../../utilities/LinkActivation.js";
import { delegate } from '@iyulab/components/utilities/listen-in-shadow';
import { Locale } from '@iyulab/components/utilities/locale';

/**
 * 테이블 셀 데이터 타입.
 *
 * `text` 는 **글자**다 — 그대로 보이고, 검색·정렬·CSV/XLS 내려받기가 이것을 쓴다. 서식이 있는 셀(마크다운의
 * 굵게·코드·링크)은 `html` 에 마크업을 따로 싣는다 — 그러면 화면은 `html` 을, 검색·정렬·내려받기는 여전히 `text` 를 쓴다.
 * 종전에는 `text` 하나가 마크업이라 이름과 달리 글자를 HTML 로 그렸고(넣은 문자열에 따라 마크업 주입),
 * 검색·정렬·내려받기가 태그까지 읽었다.
 */
export interface TableCell {
  /** 셀의 글자 — 표시(`html` 이 없을 때) · 검색 · 정렬 · 내려받기 */
  text: string;
  /**
   * 셀을 서식과 함께 그릴 **신뢰된** HTML 마크업 — 화면에만 쓰인다. `UMarkedBlock` 이 자기 마크다운 렌더러
   * (원시 HTML 은 글자로, 위험한 링크 프로토콜 차단)의 출력으로 채운다. 외부 문자열을 그대로 넣지 말 것.
   */
  html?: string;
  /** 화면의 글자와 다른 원래 값 — 정렬과 내려받기가 `text` 대신 쓴다(보이는 것은 `1,284`, 값은 `1284`). */
  value?: string | number;
  /**
   * 글자 아래 작게 붙는 둘째 줄 — 이름 아래의 코드. 검색에 걸린다. 머리 칸에 적으면 그 줄의 이름이고 화면에는 보이지 않는다 —
   * 내려받는 파일에서는 그 이름의 칸이 하나 더 선다.
   */
  detail?: string;
  /** 셀 내용의 정렬 방식. 기본값은 "left" */
  align: "left" | "center" | "right" | null;
}

/** 바닥 줄 — 셀을 그대로 주거나, 보이는 행을 받아 셀을 내는 함수로 준다. */
export type TableFooter = TableCell[] | ((rows: TableCell[][]) => TableCell[]);

/** 검색어 하이라이트의 등록 이름 — 스타일의 `::highlight(u-table-block-search)` 와 같다. */
const SEARCH_HIGHLIGHT = 'u-table-block-search';

/**
 * 모든 표가 나눠 쓰는 하이라이트 하나(등록은 문서 전역이다). 지원하지 않는 브라우저에서는 없다 — 그때는
 * 검색이 행을 거르기만 하고 글자를 칠하지 않는다.
 */
function searchHighlight(): Highlight | undefined {
  const registry = typeof CSS !== 'undefined' ? CSS.highlights : undefined;
  if (!registry || typeof Highlight === 'undefined') return undefined;
  let highlight = registry.get(SEARCH_HIGHLIGHT);
  if (!highlight) {
    highlight = new Highlight();
    registry.set(SEARCH_HIGHLIGHT, highlight);
  }
  return highlight;
}

/** 테이블 정렬 상태 */
export interface SortState {
  /** 현재 정렬 기준이 되는 컬럼 인덱스. -1이면 정렬 안 된 상태 */
  index: number;
  /** 정렬 방향. "asc"는 오름차순, "desc"는 내림차순 */
  dir: "asc" | "desc";
}

/**
 * 마크다운 테이블 데이터를 렌더링하는 컴포넌트입니다.
 * 컬럼 정렬, CSV 다운로드 기능을 지원합니다.
 * light DOM 내 `<script type="application/json">` 에서 데이터를 자동으로 읽어냅니다.
 *
 * @csspart base - 블록의 상자(테두리 · 모서리 · 여백)
 * @csspart note - 표 아래의 한 줄(`note`)
 * @csspart sort-button - 칸 머리의 정렬 단추
 *
 * @event link-activate - 사람이 렌더된 링크를 활성화했다(클릭 · 가운데 클릭 · Enter). 취소 가능 — 막으면 브라우저 이동도 막힌다. detail: `LinkActivateEventDetail`
 */
@customElement("u-table-block")
export class UTableBlock extends UDataElement {
  /** 렌더된 링크를 누르면 `link-activate` 로 호스트에 묻는다(`LinkActivation`). */
  protected readonly linkActivation = new LinkActivationController(this);

  static styles = [super.styles, styles, wordHighlightStyles];

  /** 테이블 헤더 목록. 각 헤더는 { text, align } 형식입니다. */
  @property({ type: Array }) headers: TableCell[] = [];
  /** 테이블 행 목록. 각 행은 셀 배열입니다. */
  @property({ type: Array }) rows: TableCell[][] = [];
  /**
   * 표 아래의 바닥 줄(합계). 무엇을 더할지는 앱이 정한다 — 비율 · 단가처럼 더하면 뜻이 없는 칸은 글자를 비운다.
   * 배열은 적힌 그대로 보이고 검색해도 바뀌지 않는다. 함수는 검색으로 남은 행을 받아 다시 불린다(그릴 때마다 — 싸게 둘 것).
   */
  @property({ type: Array }) footer?: TableFooter;
  /** 내려받는 파일에 바닥 줄을 넣는다 — 함수로 준 바닥 줄은 파일의 행(전체)으로 부른다. */
  @property({ type: Boolean, attribute: 'footer-in-download' }) footerInDownload: boolean = false;
  /** 셀에서 표시할 낱말들 — `u-marked-block` 의 `highlights` 와 같다. */
  @property({ type: Array }) highlights?: string[];
  /**
   * 도구 줄(검색 · 행 수 · 내려받기)을 세우는 최소 행 수. 행이 이보다 적은 표는 표만 보인다 — `Infinity` 면 언제나 표만.
   * 검색어가 걸려 있는 동안은 행이 줄어도 남는다(거른 것을 풀 길이 사라지지 않게).
   */
  @property({ type: Number, attribute: 'toolbar-min-rows' }) toolbarMinRows: number = 0;

  /** 첫 칸이 행의 이름이다 — 옆으로 굴러도 붙어 있고 보조기기가 행 머리로 읽는다. */
  @property({ type: Boolean, attribute: 'row-names' }) rowNames: boolean = false;
  /** 행의 일부만 받았을 때 전체 행 수 — 도구 줄이 이 수를 말한다. */
  @property({ type: Number, attribute: 'total-rows' }) totalRows?: number;
  /** 도구 줄의 행 수 옆에 붙는 짧은 글 — 기간 · 자료의 이름. */
  @property({ type: String }) caption?: string;
  /** 표 아래에 붙는 한 줄 — 무엇이 빠졌는지, 합계가 무엇의 합계인지. */
  @property({ type: String }) note?: string;

  @state() private loading: boolean = false;
  @state() private sort: SortState = { index: -1, dir: "asc" };
  @state() private search: string = "";
  
  private searchCache?: string;
  /** 검색 칸의 마지막 음절이 아직 IME 로 조합 중인가 — 검색 일치가 그 음절을 자모 앞부분으로 견준다. */
  @state() private searchComposing = false;
  private searchCacheComposing = false;
  private searchTimer: number | null = null;
  /** 이 표가 공유 하이라이트에 더한 범위 — 다시 그릴 때·떼어질 때 걷는다. */
  private searchRanges: Range[] = [];
  private readonly wordHighlighter = new WordHighlighter();

  protected updated(): void {
    this.paintSearch();
    this.wordHighlighter.paint(this.shadowRoot?.querySelector('table'), this.highlights);
  }

  /** 속성으로만 쓰는 표에는 읽을 스크립트가 없다 — 오류가 아니다. */
  protected override async load(data?: object): Promise<void> {
    if (!data && !this.querySelector('script[type="application/json"]')) return;
    return super.load(data);
  }

  connectedCallback(): void {
    super.connectedCallback();
    // 떼어질 때 걷은 하이라이트를 다시 그린다.
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.clearSearchRanges();
    this.wordHighlighter.clear();
  }

  render() {
    const rows = this.getFilteredSortedRows();
    const footer = this.footerCells(rows);
    const toolbar = !(this.rows.length < this.toolbarMinRows) || this.search !== "" || this.loading;

    return html`<div class="base" part="base">
      ${toolbar ? html`<div class="toolbar">
        <div class="toolbar-left">
          <u-input
            class="toolbar-search"
            type="search"
            placeholder=${messages.text('search')}
            aria-label=${messages.text('searchLabel')}
            .value=${this.search}
            @input=${this.handleSearchInput}
            @compositionend=${this.handleSearchInput}
            @change=${this.stopInnerEvent}
            @search=${this.stopInnerEvent}
          >
            <u-icon slot="prefix" lib="internal" name="search"></u-icon>
          </u-input>
          <span class="toolbar-count">
            ${messages.text('rowCount', { shown: rows.length, total: this.totalRows ?? this.rows.length })}${this.caption ? html` · <bdi>${this.caption}</bdi>` : nothing}
          </span>
        </div>
        <div class="toolbar-right">
          <u-button appearance="outlined" color="neutral" ${delegate('click', this.handleDownloadXLS)} title=${messages.text('excelDownload')}>
            XLS
            <u-icon slot="suffix" lib="internal-chat" name="download"></u-icon>
          </u-button>
          <u-button appearance="outlined" color="neutral" ${delegate('click', this.handleDownloadCSV)} title=${messages.text('csvDownload')}>
            CSV
            <u-icon slot="suffix" lib="internal-chat" name="download"></u-icon>
          </u-button>
        </div>
      </div>` : nothing}
      <div class="table-wrapper" scrollable>
        <table class=${this.rowNames ? 'named' : ''}>
          <thead ?hidden=${!this.headers.length}>
            <tr>
              ${repeat(this.headers, (_, i) => i, (h, i) => {
                const isActive = this.sort.index === i;
                return html`
                  <th
                    ?active=${isActive}
                    align=${ifDefined(h.align ?? undefined)}
                    aria-sort=${isActive ? (this.sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <!-- 정렬은 머리 칸 전체를 채우는 버튼이다 — 클릭만 받는 th 는 키보드로 닿지 않았다. -->
                    <button type="button" class="sort-button" part="sort-button"
                      @click=${() => this.handleSortColumn(i)}>
                      ${this.cellContent(h)}
                      <u-icon
                        class="sort-icon"
                        lib="internal-chat"
                        name=${isActive ? (this.sort.dir === "asc" ? "sort-ascending-letters" : "sort-descending-letters") : "arrows-sort"}
                      ></u-icon>
                    </button>
                  </th>
                `;
              })}
            </tr>
          </thead>
          <tbody>
            ${this.loading 
              ? html`
                <tr>
                  <td colspan=${this.headers.length || 1}>
                    <u-skeleton lines="4" height="1.2em"></u-skeleton>
                  </td>
                </tr>
              `
              : repeat(rows, (_, i) => i, row => html`
                <tr>
                  ${repeat(row, (_, j) => j, (cell, j) => {
                    // 칸 최대 폭은 안쪽 상자가 갖는다 — 표 칸의 max-width 는 CSS 상 정의되지 않는다.
                    const content = html`<div class="cell"><bdi>${this.cellContent(cell)}</bdi>${cell.detail
                      ? html`<span class="detail"><bdi>${cell.detail}</bdi></span>` : nothing}</div>`;
                    const align = ifDefined(cell.align ?? undefined);
                    return this.rowNames && j === 0
                      ? html`<th scope="row" align=${align}>${content}</th>`
                      : html`<td align=${align}>${content}</td>`;
                  })}
                </tr>
            `)}
          </tbody>
          ${footer.length ? html`
            <tfoot>
              <tr>
                ${repeat(footer, (_, i) => i, cell => html`
                  <td align=${ifDefined(cell.align ?? undefined)}>
                    <div class="cell"><bdi>${this.cellContent(cell)}</bdi></div>
                  </td>
                `)}
              </tr>
            </tfoot>` : nothing}
        </table>
      </div>
      ${this.note ? html`<div class="note" part="note">${this.note}</div>` : nothing}
    </div>`;
  }

  private footerCells(rows: TableCell[][]): TableCell[] {
    return (typeof this.footer === 'function' ? this.footer(rows) : this.footer) ?? [];
  }

  /** 파일에 싣는 줄들 — 머리 · 행 전체 · (골랐으면) 바닥 줄. 화면의 검색과 정렬은 파일에 영향을 주지 않는다. */
  private downloadLines(): (string | number)[][] {
    const lines = [this.headers, ...this.rows];
    const footer = this.footerInDownload ? this.footerCells(this.rows) : [];
    if (footer.length) lines.push(footer);
    return lines.map((line, n) => line.flatMap((cell, i) => {
      const own = cell.value ?? cell.text;
      const second = this.headers[i]?.detail;
      return second === undefined ? [own] : [own, n === 0 ? second : cell.detail ?? ''];
    }));
  }

  /** 셀 내용 — 서식 마크업(`html`)이 있으면 그것을, 없으면 글자(`text`)를 그린다. */
  private cellContent(cell: TableCell) {
    // html-sink: `TableCell.html` 은 신뢰된 마크업만 싣는 명시적 필드다(UMarkedBlock 의 렌더러 출력) — 글자는 `text` 로 그린다
    return cell.html != null ? unsafeHTML(cell.html) : cell.text;
  }

  /**
   * 검색어 하이라이트 — 본문 셀의 글자 노드에서 찾은 자리를 공유 하이라이트에 범위로 더한다(CSS Custom Highlight API).
   * DOM 을 바꾸지 않는다: 종전처럼 마크업 문자열에 `<mark>` 를 끼우면 태그·엔티티 안의 글자까지 잘렸다
   * (`&amp;` 에서 «amp» 를 찾으면 엔티티가 깨졌다).
   */
  private paintSearch() {
    this.clearSearchRanges();
    const highlight = searchHighlight();
    const q = this.search.trim().toLowerCase();
    const body = this.shadowRoot?.querySelector('tbody');
    if (!highlight || !q || !body) return;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const text = node.data.toLowerCase();
      // 소문자화가 길이를 바꾸는 글자(드물다)가 있으면 위치가 어긋난다 — 그 노드는 칠하지 않는다.
      if (text.length !== node.data.length) continue;
      for (let at = text.indexOf(q); at >= 0; at = text.indexOf(q, at + q.length)) {
        const range = new Range();
        range.setStart(node, at);
        range.setEnd(node, at + q.length);
        highlight.add(range);
        this.searchRanges.push(range);
      }
    }
  }

  private clearSearchRanges() {
    const highlight = searchHighlight();
    if (highlight) for (const range of this.searchRanges) highlight.delete(range);
    this.searchRanges = [];
  }

  /**
   * 현재 검색어와 정렬 상태에 따라 필터링 및 정렬된 행 목록을 반환합니다.
   */
  private getFilteredSortedRows(): TableCell[][] {
    let rows = this.rows;

    // 검색어가 있으면 필터링 적용
    const q = this.search.trim();
    if (q) {
      // components 의 검색 일치 — 대소문자 · 발음 구별 기호를 접고, 조합 중인 음절은 자모 앞부분으로 견준다(형제 표와 같은 규칙).
      const options = { composing: this.searchComposing };
      rows = rows.filter(row => row.some(cell => Locale.matchesSearch(cell.text, q, options) || (!!cell.detail && Locale.matchesSearch(cell.detail, q, options))));
    }

    // 정렬 적용, 숫자면 숫자 비교, 아니면 글자 비교 — 앱 로캘(`Locale.get()`)의 순서로, 숫자 구간은 수로(`A-2` < `A-10`, 형제 표와 같다)
    const { index, dir } = this.sort;
    if (index < 0) return rows;

    return [...rows].sort((a, b) => {
      const av = a[index]?.value ?? a[index]?.text ?? "";
      const bv = b[index]?.value ?? b[index]?.text ?? "";
      // 빈 칸은 0 이 아니다 — 어느 방향이든 끝에 둔다.
      if (av === "" || bv === "") return Number(av === "") - Number(bv === "");
      const an = Number(av);
      const bn = Number(bv);
      const cmp = (!isNaN(an) && !isNaN(bn))
        ? an - bn
        : compareText(String(av), String(bv));
      return dir === "asc" ? cmp : -cmp;
    });
  }

  /**
   * 250ms 디바운스되어 검색어가 업데이트되는 핸들러. IME 조합 중인 음절(«서울» 의 가는 길 «ㅅ» · «성»)을 글자 그대로
   * 견주면 찾는 행을 숨기고 빈 표를 보인다 — 검색 일치가 조합 중인 음절을 자모 앞부분으로 읽으므로(`composing`) 치는
   * 도중에도 좁힌다.
   */
  private handleSearchInput(e: Event) {
    e.stopPropagation();
    const input = e.target as UInput;
    this.searchCache = input.value || "";
    this.searchCacheComposing = !!(e as InputEvent).isComposing;

    if (this.searchTimer !== null) window.clearTimeout(this.searchTimer);
    this.loading = true;

    this.searchTimer = window.setTimeout(() => {
      this.search = this.searchCache || "";
      this.searchComposing = this.searchCacheComposing;
      this.loading = false;
      this.searchTimer = null;
    }, 250);
  }

  /**
   * 안쪽 검색 칸의 이벤트(`input` · `change` · `search`)는 이 표의 일이다 — 섀도 밖으로 새면 이 요소가 내지 않는 공개 이벤트가
   * 되고, 목록 소스를 듣는 조상(`bindSource` · `u-list-page`)이 표 안의 거르기를 자기 검색어로, 입력을 감시하는 조상이 표 안의
   * 거르기를 사용자의 편집으로 오인한다.
   */
  private stopInnerEvent = (e: Event) => {
    e.stopPropagation();
  };

  /* 컬럼 헤더 클릭 시 정렬 상태를 토글하는 핸들러 */
  private handleSortColumn(index: number) {
    if (this.sort.index === index) {
      this.sort = { ...this.sort, dir: this.sort.dir === "asc" ? "desc" : "asc" };
    } else {
      this.sort = { index, dir: "asc" };
    }
  }

  /* CSV 다운로드 핸들러 */
  private handleDownloadCSV() {
    // CSV에서 쉼표, 큰따옴표, 줄바꿈이 포함된 값을 올바르게 처리하기 위한 이스케이프 함수
    const escCsv = (value: string | number) => {
      const v = String(value);
      return v.includes(",") || v.includes('"') || v.includes("\n") ? `"${v.replace(/"/g, '""')}"` : v;
    };
    const lines = this.downloadLines().map(line => line.map(escCsv).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    this.triggerDownload(`table-${Date.now()}.csv`, blob);
  }

  /* XLS 다운로드 핸들러 */
  private handleDownloadXLS() {
    // XML에서 &, <, > 문자를 올바르게 처리하기 위한 이스케이프 함수
    const escXml = (v: string) => v
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    // html-sink: 내려받는 XML 파일이다 — 문서에 들어가지 않고, 형식 이름은 두 상수 가운데 하나다
    const cell = (v: string | number) => `<Cell><Data ss:Type="${typeof v === "number" ? "Number" : "String"}">${escXml(String(v))}</Data></Cell>`;
    const row = (cells: (string | number)[]) => `<Row>${cells.map(cell).join("")}</Row>`;

    const xml = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<?mso-application progid="Excel.Sheet"?>`,
      `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"`,
      ` xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">`,
      `<Worksheet ss:Name="Sheet1"><Table>`,
      ...this.downloadLines().map(row),
      `</Table></Worksheet></Workbook>`
    ].join("\n");

    const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    this.triggerDownload(`table-${Date.now()}.xls`, blob);
  }

  /* 파일 다운로드 트리거 */
  private triggerDownload(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "u-table-block": UTableBlock;
  }
}