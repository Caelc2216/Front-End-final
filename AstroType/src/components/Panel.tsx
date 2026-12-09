


export function Panel({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <div
            className={`bg-gray-900/80 backdrop-blur-sm rounded-2xl p-6 sm:p-8 ${className ?? ''}`}>
            {children}
        </div>
    )
}