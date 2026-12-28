import googleLogo from "../assets/google-g.svg";

type GoogleButtonProps = { isBusy: boolean; onClick: () => void };

const LOGO_SIZE = 18;

export function GoogleButton({ isBusy, onClick }: GoogleButtonProps) {
    return (
        <button
            type="button"
            aria-disabled={isBusy}
            onClick={onClick}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-md bg-google-surface px-4 text-base font-medium text-google-ink transition-colors hover:bg-google-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent aria-disabled:cursor-progress aria-disabled:opacity-50"
        >
            <img src={googleLogo} alt="" width={LOGO_SIZE} height={LOGO_SIZE} />
            Sign in with Google
        </button>
    );
}
