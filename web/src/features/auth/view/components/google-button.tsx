import googleLogo from "../assets/google-g.svg";

type GoogleButtonProps = { isBusy: boolean; onClick: () => void };

const LOGO_SIZE = 20;

export function GoogleButton({ isBusy, onClick }: GoogleButtonProps) {
    return (
        <button
            type="button"
            aria-disabled={isBusy}
            onClick={onClick}
            className="google-button cursor-pointer text-base font-medium outline-none hover:ring-3 hover:ring-line focus-visible:ring-3 focus-visible:ring-ring aria-disabled:cursor-progress"
        >
            <img src={googleLogo} alt="" width={LOGO_SIZE} height={LOGO_SIZE} />
            Sign in with Google
        </button>
    );
}
