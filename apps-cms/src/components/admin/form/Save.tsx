'use client'
import {
  toast,
  useConfig,
  useDocumentInfo,
  useEditDepth,
  useForm,
  useFormFields,
  useFormModified,
  useFormProcessing,
  useHotkey,
  useOperation,
} from '@payloadcms/ui'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { NOT_SAVED, useLeave } from '../ui/kit'
import { goTo, mistakesIn } from './state'

/** The one Save button. The server checks everything, and its words are shown beside the fields. */
export const Save = () => {
  const { id, collectionSlug = '', hasPublishedDoc, setHasPublishedDoc, setUnpublishedVersionCount, uploadStatus } =
    useDocumentInfo()
  const { config, getEntityConfig } = useConfig()
  const { getFields, setModified, submit } = useForm()
  const modified = useFormModified()
  const processing = useFormProcessing()
  const operation = useOperation()
  const depth = useEditDepth()
  const button = useRef<HTMLButtonElement>(null)
  const [failed, setFailed] = useState(0)
  const collection = getEntityConfig({ collectionSlug })
  const drafts = Boolean(collection?.versions?.drafts)
  const status = useFormFields(([fields]) => fields._status?.value)
  // A page that is not on the website stays off it until someone puts it there.
  const live = !drafts || status === 'published'

  const save = useCallback(
    async (publish: boolean) => {
      const draft = drafts && !publish
      const result: any = await submit({
        skipValidation: true,
        ...(drafts
          ? {
              action: `${config.routes.api}/${collectionSlug}${id ? `/${id}` : ''}?depth=0${draft ? '&draft=true' : ''}`,
              method: id ? 'PATCH' : 'POST',
              overrides: { _status: draft ? 'draft' : 'published' },
            }
          : {}),
      })
      const saved = Boolean(result?.res && result.res.status < 400)
      if (saved) {
        if (drafts && !draft) {
          setHasPublishedDoc(true)
          setUnpublishedVersionCount(0)
        }
        return true
      }
      // Payload counts a refused save as done. The changes are still only on this screen.
      setModified(true)
      setFailed((count) => count + 1)
      return false
    },
    [collectionSlug, config.routes.api, drafts, id, setHasPublishedDoc, setModified, setUnpublishedVersionCount, submit],
  )
  useEffect(() => {
    if (!failed) return
    const fields = collection?.fields || []
    const [first] = mistakesIn(getFields(), fields, config.blocksMap)
    // The list at the top already says what is wrong, so the pop-up would only say it twice.
    if (first && depth < 2) {
      setTimeout(() => toast.dismiss(), 400)
      goTo(fields, first.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed])

  const off = processing || uploadStatus === 'uploading' || (operation === 'update' && !modified)
  useHotkey({ cmdCtrlKey: true, editDepth: depth, keyCodes: ['s'] }, (event) => {
    event.preventDefault()
    event.stopPropagation()
    button.current?.click()
  })
  const leave = useLeave(modified && depth < 2, () => save(live), false)
  return (
    <React.Fragment>
      {!live && (
        <button
          className="kv-b2"
          disabled={processing}
          onClick={() => void save(true).catch(() => toast.error(NOT_SAVED))}
          type="button"
        >
          {hasPublishedDoc ? 'Put these changes on the website' : 'Put on the website'}
        </button>
      )}
      <button
        className="kv-b1"
        disabled={off}
        id="action-save"
        onClick={() => void save(live)}
        ref={button}
        type="button"
      >
        {processing ? 'Saving…' : 'Save changes'}
      </button>
      {leave}
    </React.Fragment>
  )
}
/** `Save` above handles drafts too, so Payload's second button is not shown. */
export const SaveDraft = () => null
