# ConversationListController

```ts
import { ConversationListController } from '@iyulab/chat-components';
```

Reads, searches, renames and deletes conversations through a source that has `list`. It draws nothing.

```ts
const list = new ConversationListController(source, (state) => {
  el.items = state.items;
  el.loading = state.status === 'loading';
  el.failed = state.status === 'failed';
  el.more = state.more;
  el.loadingMore = state.loadingMore;
  el.refused = state.refused;
});
el.renamable = list.canRename;
el.removable = list.canRemove;
void list.load();
```

| Method | Description |
|--------|-------------|
| `load(search?)` | Reads from the start; with `search`, what matches |
| `more()` | Reads the next page |
| `refresh()` | Reads the first page again without a skeleton, for a title the server chose |
| `touch(item)` | Puts a conversation that was just asked at the top. A new one is not added while searching |
| `rename(id, title)`, `remove(id)` | Shown at once. Put back, with `state.refused`, when the source does not take it; resolves to whether it did |
| `canRename`, `canRemove` | Whether the source can |
| `dispose()` | Lets go of what is being read |

`state` is `{ items, status: 'loading' | 'ready' | 'failed', error?, search, more, loadingMore, refused? }`, a new object
after every change.
