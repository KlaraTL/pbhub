import { useEffect, useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldError, type SubmitHandler, type UseFormRegisterReturn } from "react-hook-form";
import useAuth from "../hooks/useAuth";
import type { GameDetails } from "../types/game.types";
import type { EditForm } from "../types/form.types";
import { createVenue, getVenues, updateGame, updateVenuePrice, type VenueOption } from "../service/gameService";
import { LEVELS, toDateVal, toTimeVal } from "../utils/gameFormat";
import { errClass, inputClass, labelClass, pillClass } from "../style/formClasses";

// 24-timmarsformat var 30:e minut från 06:00 till 23:30
const BASE_TIME_OPTIONS = Array.from({ length: 36 }, (_, i) => {
    const totalMinutes = (6 + Math.floor(i / 2)) * 60 + (i % 2) * 30;
    const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const minutes = String(totalMinutes % 60).padStart(2, "0");
    return `${hours}:${minutes}`;
});

const buildTimeOptions = (...extraTimes: (string | undefined)[]) => {
    const set = new Set<string>(BASE_TIME_OPTIONS);
    for (const t of extraTimes) {
        const normalized = t?.slice(0, 5);
        if (normalized) set.add(normalized);
    }
    return Array.from(set).sort();
};

const Field = ({ label, error, className = "", children }: { label: string; error?: FieldError; className?: string; children: ReactNode }) => (
    <label className={`${labelClass} min-w-0 ${className}`}>
        {label}
        {children}
        {error && <span className={errClass}>{error.message}</span>}
    </label>
);

const RadioPills = ({
    legend,
    options,
    registration,
}: {
    legend: string;
    options: readonly { value: string; label: string }[];
    registration: UseFormRegisterReturn;
}) => (
    <fieldset className="min-w-0">
        <legend className="mb-3 text-lg font-bold">{legend}</legend>
        <div className="flex flex-wrap gap-2.5 sm:gap-3">
            {options.map((o) => (
                <label key={o.value} className="cursor-pointer">
                    <input type="radio" value={o.value} className="peer sr-only" {...registration} />
                    <span className={pillClass}>{o.label}</span>
                </label>
            ))}
        </div>
    </fieldset>
);

const FORMS = [
    { value: "Dubbel", label: "Dubbel" },
    { value: "Singel", label: "Singel" },
];

type Props = {
    game: GameDetails;
    isAdmin: boolean;
    onSaved: () => Promise<void>;
    onCancel: () => void;
};

const EditGameForm = ({ game, isAdmin, onSaved, onCancel }: Props) => {
    const { profile } = useAuth();
    const [venues, setVenues] = useState<VenueOption[] | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    const minSpots = Math.max(1, game.game_participants.length - 1);

    const buildFormValues = (): EditForm => ({
        form: game.form,
        venueId: game.venue_id ? String(game.venue_id) : "",
        venuePrice: game.venues?.price ?? "",
        customVenueName: "",
        customCity: "",
        date: toDateVal(game.starts_at),
        startTime: toTimeVal(game.starts_at).slice(0, 5),
        endTime: toTimeVal(game.ends_at).slice(0, 5),
        spots: Math.max(1, game.max_players - 1),
        level: game.level,
        organizerName: game.organizer_name ?? "",
        about: game.about ?? "",
    });

    const {
        control,
        register,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<EditForm>({
        defaultValues: buildFormValues(),
    });

    const selectedVenueId = useWatch({ control, name: "venueId" });
    const isCustom = selectedVenueId === "__custom__";
    const watchedStart = useWatch({ control, name: "startTime" });
    const watchedEnd = useWatch({ control, name: "endTime" });
    const timeOptions = buildTimeOptions(toTimeVal(game.starts_at), toTimeVal(game.ends_at), watchedStart, watchedEnd);

    useEffect(() => {
        let cancelled = false;
        const city = profile?.city;
        getVenues().then((data) => {
            if (cancelled) return;
            const list = Array.isArray(data) ? data : [];
            const sorted = [...list.filter((v) => v.city === city), ...list.filter((v) => v.city !== city)];

            if (game.venue_id && !sorted.some((v) => String(v.id) === String(game.venue_id))) {
                sorted.unshift({
                    id: String(game.venue_id),
                    name: game.venues?.name ?? "Vald plats",
                    area: game.venues?.area ?? "",
                    city: game.venues?.city ?? city ?? "",
                    price: game.venues?.price ?? null,
                });
            }

            setVenues(sorted);
            reset(buildFormValues());
        });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [game.id, game.venue_id, profile?.city]);

    const handleVenueChange = (nextVenueId: string) => {
        if (nextVenueId === "__custom__") {
            setValue("venuePrice", "");
            return;
        }
        const matched = venues?.find((v) => String(v.id) === nextVenueId);
        if (matched) {
            setValue("venuePrice", matched.price ?? "");
        }
    };

    const onSubmit: SubmitHandler<EditForm> = async (data) => {
        setSaveError(null);
        const cleanPrice = data.venuePrice.trim() || null;

        let venueId = data.venueId || String(game.venue_id);
        if (data.venueId === "__custom__") {
            const city = data.customCity.trim();
            const { id: createdId, error } = await createVenue({
                name: data.customVenueName.trim(),
                area: city,
                city,
                price: cleanPrice,
            });
            if (error || !createdId) {
                setSaveError(error?.message ?? "Kunde inte spara den egna platsen.");
                return;
            }
            venueId = String(createdId);
        } else {
            const { error: priceError } = await updateVenuePrice(venueId, cleanPrice);
            if (priceError) {
                setSaveError(priceError.message ?? "Kunde inte uppdatera bankostnaden.");
                return;
            }
        }

        const { error } = await updateGame(game.id, {
            venue_id: venueId,
            starts_at: new Date(`${data.date}T${data.startTime}`).toISOString(),
            ends_at: new Date(`${data.date}T${data.endTime}`).toISOString(),
            level: data.level,
            form: data.form,
            max_players: Number(data.spots) + 1,
            about: data.about.trim() || null,
            ...(isAdmin ? { organizer_name: data.organizerName.trim() || null } : {}),
        });

        if (error) {
            setSaveError(error.message ?? "Kunde inte uppdatera spelet.");
            return;
        }
        await onSaved();
    };

    const venueList = venues ?? [];
    const venueField = register("venueId", {
        required: "Välj en plats",
        onChange: (e) => handleVenueChange(e.target.value),
    });

    const mobileSafeInput = (hasError = false) => `${inputClass(hasError)} min-w-0 max-w-full`;
    const timeSelectClass = (hasError = false) => `${mobileSafeInput(hasError)} cursor-pointer appearance-none pr-11`;

    const chevronSvg = (
        <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-white/80"
        >
            <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );

    return (
        <div className="mx-auto w-full max-w-6xl min-w-0 overflow-x-hidden px-4 pt-6 sm:px-8 sm:pt-8">
            <div className="w-full min-w-0 rounded-3xl border border-[#2A3655] bg-[#172241] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:rounded-[28px] sm:p-10">
                <h2 className="mb-5 text-2xl font-extrabold sm:mb-6">Redigera spelet</h2>
                {saveError && <p className="mb-5 rounded-2xl bg-red-500/15 p-4 font-semibold text-red-300 sm:mb-6">{saveError}</p>}

                <form onSubmit={handleSubmit(onSubmit)} className="flex min-w-0 flex-col gap-5 sm:gap-7" noValidate>
                    <RadioPills legend="Spelform" options={FORMS} registration={register("form")} />

                    <div className="flex min-w-0 flex-col gap-3">
                        <Field label="Plats" error={errors.venueId}>
                            <div className="relative w-full min-w-0">
                                <select
                                    disabled={venues === null}
                                    className={`${mobileSafeInput(!!errors.venueId)} truncate appearance-none pr-12`}
                                    {...venueField}
                                >
                                    <option value="">{venues === null ? "Hämtar platser …" : "Välj plats …"}</option>
                                    {[...new Set(venueList.map((v) => v.city))].map((city) => (
                                        <optgroup key={city} label={city}>
                                            {venueList
                                                .filter((v) => v.city === city)
                                                .map((v) => (
                                                    <option key={v.id} value={String(v.id)}>
                                                        {v.name}
                                                        {v.area ? `, ${v.area}` : ""}
                                                    </option>
                                                ))}
                                        </optgroup>
                                    ))}
                                    <option value="__custom__">Annan plats (skriv själv) …</option>
                                </select>
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/80 sm:right-5"
                                >
                                    <path
                                        d="M5 7.5L10 12.5L15 7.5"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </div>
                        </Field>

                        {isCustom && (
                            <div className="mt-1 grid min-w-0 gap-4 rounded-2xl border border-[#2A3655] bg-[#131C36] p-4 sm:grid-cols-2">
                                <Field label="Bana / plats" error={errors.customVenueName}>
                                    <input
                                        placeholder="T.ex. Hammarbyhallen, bana 2"
                                        className={mobileSafeInput(!!errors.customVenueName)}
                                        {...register("customVenueName", { validate: (v) => v.trim().length > 0 || "Skriv in en plats" })}
                                    />
                                </Field>
                                <Field label="Ort" error={errors.customCity}>
                                    <input
                                        placeholder="T.ex. Eskilstuna"
                                        className={mobileSafeInput(!!errors.customCity)}
                                        {...register("customCity", { validate: (v) => v.trim().length > 0 || "Skriv in en ort" })}
                                    />
                                </Field>
                            </div>
                        )}
                    </div>

                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
                        <Field label="Bankostnad (valfritt)">
                            <input placeholder="T.ex. 80 kr/pers eller 320 kr/bana" className={mobileSafeInput()} {...register("venuePrice")} />
                        </Field>
                        <Field label="Datum" error={errors.date}>
                            <input type="date" className={mobileSafeInput(!!errors.date)} {...register("date", { required: "Välj ett datum" })} />
                        </Field>
                    </div>

                    <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                        <Field label="Start" error={errors.startTime}>
                            <div className="relative w-full min-w-0">
                                <select className={timeSelectClass(!!errors.startTime)} {...register("startTime", { required: "Välj starttid" })}>
                                    {timeOptions.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                                {chevronSvg}
                            </div>
                        </Field>
                        <Field label="Slut" error={errors.endTime}>
                            <div className="relative w-full min-w-0">
                                <select
                                    className={timeSelectClass(!!errors.endTime)}
                                    {...register("endTime", {
                                        required: "Välj sluttid",
                                        validate: (v) => v > watchedStart || "Sluttiden måste vara efter starttiden",
                                    })}
                                >
                                    {timeOptions.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                                {chevronSvg}
                            </div>
                        </Field>
                        <Field label="Lediga platser" error={errors.spots} className="col-span-2 sm:col-span-1">
                            <input
                                type="number"
                                min={minSpots}
                                max={11}
                                className={mobileSafeInput(!!errors.spots)}
                                {...register("spots", {
                                    valueAsNumber: true,
                                    min: { value: minSpots, message: `Minst ${minSpots}` },
                                    max: { value: 11, message: "Högst 11" },
                                })}
                            />
                        </Field>
                    </div>

                    <RadioPills legend="Nivå" options={LEVELS} registration={register("level")} />

                    {isAdmin && (
                        <Field label="Arrangör (bara för admin, valfritt)">
                            <input placeholder="T.ex. Kanalhallen" className={mobileSafeInput()} {...register("organizerName")} />
                        </Field>
                    )}

                    <Field label="Om spelet (valfritt)">
                        <textarea rows={4} maxLength={400} className={`${mobileSafeInput()} h-auto py-4`} {...register("about")} />
                    </Field>

                    <div className="flex flex-col-reverse gap-3 border-t border-[#2A3655] pt-5 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
                        <button type="button" onClick={onCancel} className="py-2 text-center font-bold text-[#A3AEC4] hover:text-white">
                            Avbryt
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-14 w-full rounded-full bg-ball px-8 text-lg font-extrabold text-navy transition hover:brightness-105 disabled:opacity-60 sm:w-auto"
                        >
                            {isSubmitting ? "Sparar ändringar …" : "Spara ändringar"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditGameForm;
