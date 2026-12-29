import { useTranslation } from "react-i18next"
import type { UploadProgress } from "../services/upload"

type UploadProgressBarProps = {
    progress: UploadProgress
}

export default function UploadProgressBar({ progress }: UploadProgressBarProps) {
    
    const { t } = useTranslation()

    const percent = progress.phase === "uploading" ? progress.percent : null
    const label = progress.phase === "processing"
        ? t("upload.processing")
        : t("upload.uploading")

    return (
        <div className="flex w-full flex-col gap-1">
            <div className="flex justify-between text-xs text-soft-text">
                <span role="status">
                    { label }
                </span>
                { percent !== null && (
                    <span aria-hidden="true">{ percent }%</span>
                )}
            </div>

            <div role="progressbar"
                    aria-label={label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent ?? undefined}
                    className="h-2 w-full overflow-hidden rounded-full bg-soft-text/20">
                <div style={{ width: percent === null ? "100%" : `${percent}%`}}
                        className={`h-full rounded-full bg-cyan-400
                                    transition-[width] duration-200 motion-reduce:transition-none
                                    ${percent === null ? "animate-pulse motion-reduce:animate-none" : ""}`}>
                </div>
            </div>
        </div>
    )
}