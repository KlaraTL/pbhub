const HeroBackgroundSmall = () => {
    return (
        <div className="absolute inset-0 overflow-hidden bg-navy" aria-hidden="true">
            <svg
                className="absolute -bottom-6 -right-10 h-72 w-136 max-w-none opacity-60 sm:h-80 sm:w-176 sm:opacity-100"
                viewBox="0 0 460 230"
                preserveAspectRatio="xMaxYMax meet"
            >
                <polygon points="0,230 460,230 460,0 140,0" fill="#1C3566" fillOpacity="0.6" />
                <g fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="3">
                    <polygon points="80,230 460,230 460,40 190,40" />
                    <line x1="130" y1="150" x2="460" y2="150" />
                    <line x1="310" y1="150" x2="310" y2="230" />
                </g>
                <line x1="105" y1="118" x2="460" y2="118" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="4" />
            </svg>
        </div>
    );
};

export default HeroBackgroundSmall;
