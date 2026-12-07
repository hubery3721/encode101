import type { InjectionKey, Ref } from 'vue'

export interface EditCtx {
  /** Field being edited; only one at a time */
  editing: Ref<string | null>
  /** Field changed most recently, highlighted */
  highlight: Ref<string | null>
  /** Commit an edit; return false to keep the editor open (validation failed) */
  commit: (field: string, value: string) => boolean
}

export const EDIT_CTX: InjectionKey<EditCtx> = Symbol('url-edit-ctx')
