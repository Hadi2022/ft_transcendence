import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Download, FileText } from "lucide-react"

type PostTextProps = {
    src: string
    originalFileName: string | null
    variant?: "feed" | "profile" | "detail"
}

type TextState =
    | { status: "loading" }
    | { status: "success"; content: string }
    | { status: "error" }

export default function PostText(props: PostTextProps) {
    return <PostTextContent key={props.src} {...props} />
}

function PostTextContent({
    src,
    originalFileName,
    variant = "feed"
}: PostTextProps) {
    const { t } = useTranslation()

    const [state, setState] = useState<TextState>({
        status: "loading"
    })

    const fileName = originalFileName || "document.txt"
    const isProfile = variant === "profile"

    useEffect(() => {
        const controller = new AbortController()

        async function loadText() {
            try {
                const response = await fetch(src, {
                    signal: controller.signal
                })

                if (!response.ok)
                    throw new Error("Failed to load text document")

                const content = await response.text()

                if (!controller.signal.aborted) {
                    setState({
                        status: "success",
                        content
                    })
                }
            } catch {
                if (!controller.signal.aborted)
                    setState({ status: "error" })
            }
        }

        void loadText()

        return () => controller.abort()
    }, [src])

    if (isProfile) {
        return (
            <div className="flex aspect-square w-full min-w-0 flex-col
                            gap-2 overflow-hidden bg-surface p-3 pb-8">
                <div className="flex min-w-0 items-center gap-2">
                    <FileText
                        aria-hidden="true"
                        className="size-5 shrink-0 text-primary"
                    />

                    <span className="truncate text-xs font-medium">
                        {fileName}
                    </span>
                </div>

                {state.status === "loading" && (
                    <span className="text-xs text-soft-text">
                        {t("posts.text.loading")}
                    </span>
                )}

                {state.status === "error" && (
                    <span className="text-xs text-soft-text">
                        {t("posts.text.loadError")}
                    </span>
                )}

                {state.status === "success" && (
                    <pre
                        aria-hidden="true"
                        className="min-h-0 flex-1 overflow-hidden
                                    whitespace-pre-wrap [overflow-wrap:anywhere]
                                    font-mono text-xs leading-relaxed
                                    text-soft-text"
                    >
                        {Array.from(state.content).slice(0, 500).join("")}
                    </pre>
                )}
            </div>
        )
    }

    return (
        <div className={`flex w-full min-w-0 flex-col gap-3
                        overflow-hidden rounded-lg bg-transcendence p-3
                        ${variant === "feed"
                            ? "aspect-square"
                            : "min-h-64 max-h-[70vh]"}`}>

            <div className="flex min-w-0 items-center gap-2">
                <FileText
                    aria-hidden="true"
                    className="size-5 shrink-0 text-primary"
                />

                <span className="min-w-0 flex-1 truncate text-sm font-medium"
                        title={fileName}>
                    {fileName}
                </span>

                <a href={src}
                    download={fileName}
                    aria-label={t("posts.text.download", {
                        fileName
                    })}
                    title={t("posts.text.download", {
                        fileName
                    })}
                    className="shrink-0 rounded-md p-2 text-soft-text
                                transition-colors hover:bg-surface
                                hover:text-text
                                focus-visible:outline-2
                                focus-visible:outline-primary">
                    <Download
                        aria-hidden="true"
                        className="size-5"
                    />
                </a>
            </div>

            {state.status === "loading" && (
                <div role="status"
                    className="flex flex-1 items-center justify-center
                                text-sm text-soft-text">
                    {t("posts.text.loading")}
                </div>
            )}

            {state.status === "error" && (
                <div role="alert"
                    className="flex flex-1 items-center justify-center
                                text-sm text-danger">
                    {t("posts.text.loadError")}
                </div>
            )}

            {state.status === "success" && (
                <pre
                    tabIndex={0}
                    role="region"
                    aria-label={t("posts.text.content", {
                        fileName
                    })}
                    className="min-h-0 flex-1 overflow-auto
                                whitespace-pre-wrap [overflow-wrap:anywhere]
                                rounded-md bg-surface p-3 font-mono
                                text-sm leading-relaxed
                                focus-visible:outline-2
                                focus-visible:outline-primary"
                >
                    {state.content}
                </pre>
            )}
        </div>
    )
}
