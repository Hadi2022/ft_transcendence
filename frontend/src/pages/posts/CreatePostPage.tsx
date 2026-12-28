import { useEffect, useId, useRef, useState, type ChangeEvent, type SubmitEvent } from "react"
import { useTranslation } from "react-i18next"
import { getImageSize } from "../../utils/image"
import { POST_TEXT_MIME, validateTextFile } from "../../utils/text"
import { useLocation, useNavigate } from "react-router"
import { ApiError } from "../../services/api"
import { ErrorDetails } from "@transcendence/shared/errors/error-details"
import { createPost } from "../../services/posts"
import type { UploadProgress } from "../../services/upload"
import UploadProgressBar from "../../components/UploadProgressBar"

const POST_IMAGE_MAX_SIZE = 6 * 1024 * 1024
const POST_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const CAPTION_MAX_LENGTH = 400
const POST_IMAGE_MAX_PIXELS = 25_000_000 // same as backend MAX_IMAGE_PIXELS

type SelectedFile =
    | {
        type: "image"
        file: File
        previewUrl: string
    }
    | {
        type: "text"
        file: File
        content: string
    }

function getCreatePostErrorKey(
    err: unknown,
    fileType: SelectedFile["type"]
): string {
    if (err instanceof TypeError)
        return "posts.create.network"
    if (!(err instanceof ApiError))
        return "posts.create.publishError"
    if (err.status === 401)
        return "posts.create.sessionExpired"
    const detail = err.details.file
        ?? err.details.text
        ?? err.details.image
    if (
        err.status === 413 ||
        detail === ErrorDetails.IMAGE_TOO_LARGE ||
        detail === ErrorDetails.FILE_TOO_LARGE
    ) {
        return fileType === "text"
            ? "posts.create.textTooLarge"
            : "posts.create.tooLarge"
    }
    if (
        detail === ErrorDetails.IMAGE_INVALID_FORMAT ||
        detail === ErrorDetails.FILE_INVALID_FORMAT
    )
        return "posts.create.invalidType"
    if (detail === ErrorDetails.IMAGE_INVALID_CONTENT)
        return "posts.create.invalidImage"
    if (detail === ErrorDetails.FILE_INVALID_CONTENT)
        return "posts.create.invalidText"
    if (detail === ErrorDetails.FILE_NAME_TOO_LONG)
        return "posts.create.fileNameTooLong"
    if (err.details.caption)
        return "posts.create.invalidCaption"
    return "posts.create.publishError"
}

export default function CreatePostPage() {

    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    
    const from = (location.state as {from?: string} | null)?.from ?? "/"

    const [selectedFile, setSelectedFile] = useState<SelectedFile|null>(null)
    const [fileError, setFileError] = useState<string|null>(null)
    const [caption, setCaption] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string|null>(null)
    const [progress, setProgress] = useState<UploadProgress|null>(null)

    const inputRef = useRef<HTMLInputElement>(null)
    const validationIdRef = useRef(0)
    const abortRef = useRef<AbortController|null>(null)
    const submittingRef = useRef(false)

    const hintId = useId()
    const captionId = useId()
    const counterId = useId()

    useEffect(() => {
        const validationRef = validationIdRef

        return () => {
            validationRef.current++
            abortRef.current?.abort()
        }
    }, [])

    useEffect(() => {
        if (selectedFile?.type !== "image") return

        const url = selectedFile.previewUrl

        return () => URL.revokeObjectURL(url)
    }, [selectedFile])

    async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        e.target.value = ""
        if (!file) return

        const validationId = ++validationIdRef.current
        setSelectedFile(null)
        setFileError(null)
        setSubmitError(null)

        if (
            file.type === POST_TEXT_MIME ||
            file.name.toLowerCase().endsWith(".txt")
        ) {
            const result = await validateTextFile(file)

            if (validationId !== validationIdRef.current) return

            if (!result.valid) {
                switch (result.error) {
                    case "invalidType":
                        setFileError("posts.create.invalidType")
                        break
                    case "tooLarge":
                        setFileError("posts.create.textTooLarge")
                        break
                    case "invalidContent":
                        setFileError("posts.create.invalidText")
                        break
                    case "readError":
                        setFileError("posts.create.readError")
                        break
                }
                return
            }

            setSelectedFile({
                type: "text",
                file,
                content: result.content
            })
            return
        }

        if (!POST_IMAGE_TYPES.includes(file.type)) {
            setFileError("posts.create.invalidType")
            return
        }

        if (file.size > POST_IMAGE_MAX_SIZE) {
            setFileError("posts.create.tooLarge")
            return
        }

        const size = await getImageSize(file)
        if (validationId !== validationIdRef.current) return

        if (!size) {
            setFileError("posts.create.invalidImage")
            return
        }

        if (size.width * size.height > POST_IMAGE_MAX_PIXELS) {
            setFileError("posts.create.tooManyPixels")
            return
        }

        setSelectedFile({
            type: "image",
            file,
            previewUrl: URL.createObjectURL(file)
        })
    }

    function openFilePicker() {
        inputRef.current?.click()
    }

    function handleRemoveFile() {
        validationIdRef.current++
        setSelectedFile(null)
        setFileError(null)
        setSubmitError(null)
    }

    function handleCancel() {
        navigate(from, {replace: true})
    }

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!selectedFile || submittingRef.current) return
        submittingRef.current = true

        setSubmitError(null)
        setFileError(null)
        setIsSubmitting(true)

        const controller = new AbortController()
        abortRef.current = controller

        try {
            const post = await createPost(
                selectedFile.file,
                caption,
                controller.signal,
                setProgress
            )

            navigate(`/posts/${post.id}`, {
                replace: true,
                state: { created: true }
            })
        } catch (err) {
            if (controller.signal.aborted) return

            const key = getCreatePostErrorKey(err, selectedFile.type)

            if (
                err instanceof ApiError &&
                (err.details.image || err.details.text || err.details.file)
            )
                setFileError(key)
            else
                setSubmitError(key)
        } finally {
            submittingRef.current = false
            abortRef.current = null

            if (!controller.signal.aborted) {
                setIsSubmitting(false)
                setProgress(null)
            }
        }
    }
    
    return (
        <div className="mx-auto flex w-full min-w-0 max-w-lg flex-col gap-6">
            <header>
                <h3 className="text-lg font-semibold">{ t("posts.create.title") }</h3>
                <p className="text-sm text-soft-text">{ t("posts.create.subtitle") }</p>
            </header>

            <form onSubmit={handleSubmit} noValidate
                    className="flex min-w-0 flex-col gap-5 rounded-xl bg-surface p-4 sm:p-6">
                <input ref={inputRef} type="file" hidden
                        accept={[...POST_IMAGE_TYPES, ".txt", POST_TEXT_MIME].join(",")}
                        disabled={isSubmitting}
                        onChange={handleFileChange} />

                <div className="min-w-0 space-y-2">
                    <span className="block text-sm font-semibold uppercase tracking-wide">
                        { t("posts.create.fileLabel") }
                    </span>

                    { selectedFile ? (
                        <div className="relative min-w-0 overflow-hidden rounded-lg
                                        bg-transcendence">

                            { selectedFile.type === "image" ? (
                                <div className="aspect-square w-full">
                                    <img src={selectedFile.previewUrl}
                                            alt={ t("posts.create.previewAlt") }
                                            className="size-full object-contain" />
                                </div>
                            ) : (
                                <div className="min-w-0 p-3 pt-14">
                                    <p className="mb-3 truncate text-sm font-medium"
                                        title={selectedFile.file.name}>
                                        { selectedFile.file.name }
                                    </p>

                                    <pre
                                        tabIndex={0}
                                        role="region"
                                        aria-label={t("posts.create.textPreview")}
                                        className="max-h-80 min-h-40 w-full overflow-auto
                                                    whitespace-pre-wrap [overflow-wrap:anywhere]
                                                    rounded-md bg-surface p-3 font-mono
                                                    text-sm leading-relaxed
                                                    focus-visible:outline-2
                                                    focus-visible:outline-primary"
                                    >
                                        {selectedFile.content}
                                    </pre>
                                </div>
                            )}

                            <div className="absolute right-2 top-2 flex gap-2">
                                <button type="button" onClick={openFilePicker}
                                        disabled={isSubmitting}
                                        className="rounded-md bg-black/60 px-3 py-1.5 text-xs
                                                    font-medium text-white
                                                    hover:bg-black/80 transition-colors
                                                    cursor-pointer
                                                    disabled:opacity-50
                                                    disabled:cursor-not-allowed">
                                    { t("posts.create.changeFile") }
                                </button>

                                <button type="button" onClick={handleRemoveFile}
                                        disabled={isSubmitting}
                                        className="rounded-md bg-black/60 px-3 py-1.5 text-xs
                                                    font-medium text-white
                                                    hover:bg-danger transition-colors
                                                    cursor-pointer
                                                    disabled:opacity-50
                                                    disabled:cursor-not-allowed">
                                    { t("posts.create.removeFile") }
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button type="button" onClick={openFilePicker}
                                disabled={isSubmitting}
                                aria-describedby={hintId}
                                className="flex aspect-square w-full flex-col items-center
                                            justify-center gap-3 rounded-lg border-2 border-dashed
                                            border-soft-text/30 text-soft-text hover:border-primary
                                            hover:text-text transition-colors cursor-pointer
                                            disabled:opacity-50 disabled:cursor-not-allowed">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    strokeWidth="1.5" className="size-10" aria-hidden="true">
                                <rect x="3" y="4" width="18" height="16" rx="2" />
                                <circle cx="9" cy="10" r="2" />
                                <path d="m21 16-5-5-9 9" />
                            </svg>
                            <span className="font-medium">
                                { t("posts.create.selectFile") }
                            </span>
                        </button>
                    )}

                    <p id={hintId} className="text-xs text-soft-text">
                        { t("posts.create.fileHint") }
                    </p>

                    { fileError && (
                        <p role="alert" className="text-sm text-danger">
                            { t(fileError) }
                        </p>
                    )}
                </div>

                <div className="space-y-1">
                    <label htmlFor={captionId}
                            className="block text-sm font-semibold
                                        uppercase tracking-wide">
                        { t("posts.create.caption") }
                    </label>

                    <textarea id={captionId}
                                value={caption}
                                disabled={isSubmitting}
                                onChange={(e) => setCaption(e.target.value)}
                                maxLength={CAPTION_MAX_LENGTH}
                                rows={3} 
                                placeholder={ t("posts.create.captionPlaceholder") }
                                aria-describedby={counterId}
                                className="w-full resize-y rounded-md bg-white px-3
                                            py-2 text-zinc-800 focus:outline-none" />

                    <p id={counterId}
                        className={`text-right text-xs
                                    ${caption.length >= CAPTION_MAX_LENGTH
                                        ? "text-danger"
                                        : "text-soft-text"}
                                    `}>
                        { caption.length } / { CAPTION_MAX_LENGTH }
                    </p>
                </div>

                { submitError && (
                    <p role="alert" className="text-sm text-danger">{ t(submitError) }</p>
                )}
                { progress && (
                    <UploadProgressBar progress={progress} />
                )}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button type="button" onClick={handleCancel} disabled={isSubmitting}
                                className="rounded-md bg-soft-text/20 px-4 py-2
                                            text-sm font-medium hover:bg-soft-text/30
                                            transition-colors cursor-pointer
                                            disabled:opacity-50 disabled:cursor-not-allowed">
                        { t("posts.create.cancel") }
                    </button>

                    <button type="submit" disabled={!selectedFile || isSubmitting}
                                className="rounded-md bg-cyan-400 px-4 py-2 text-sm
                                            font-medium text-white hover:bg-cyan-300
                                            transition-colors cursor-pointer
                                            disabled:opacity-50 disabled:cursor-not-allowed
                                            disabled:hover:bg-cyan-400">
                        { isSubmitting ? t("posts.create.publishing") : t("posts.create.publish") }
                    </button>
                </div>

            </form>
        </div>
    )
}