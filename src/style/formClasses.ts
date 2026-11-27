export const inputClass = (err?: boolean) =>
    "h-14 w-full rounded-2xl border bg-[#1E2A47] px-5 text-lg text-white placeholder:text-[#A3AEC4] " +
    `outline-none transition focus:border-[#8AB0E3] focus:ring-4 focus:ring-[#8AB0E3]/25 [color-scheme:dark] ${err ? "border-red-400" : "border-[#2A3655]"}`;

export const selectClass = (variant: "dark" | "light" = "dark") =>
    variant === "light"
        ? "h-12 w-full cursor-pointer appearance-none rounded-2xl bg-white pl-4 pr-11 font-bold text-[#13224A] outline-none transition focus:ring-4 focus:ring-[#8AB0E3]/35"
        : "h-12 w-full cursor-pointer appearance-none rounded-2xl border border-[#2A3655] bg-[#1E2A47] pl-4 pr-11 text-sm font-bold text-white outline-none transition focus:border-[#8AB0E3] focus:ring-4 focus:ring-[#8AB0E3]/25";

export const labelClass = "flex flex-col gap-3 text-lg font-bold text-white";

export const errClass = "text-base font-medium text-red-300";

export const pillClass =
    "inline-flex h-12 items-center rounded-2xl border border-[#2A3655] px-6 font-bold text-white transition " +
    "hover:border-[#A3AEC4] peer-checked:border-[#D9F24B] peer-checked:bg-[#D9F24B] peer-checked:text-[#13224A] " +
    "peer-focus-visible:ring-4 peer-focus-visible:ring-[#8AB0E3]/40";
