import { useEffect, useState, type ReactNode } from "react";
import { useForm, type FieldError, type SubmitHandler, type UseFormRegisterReturn } from "react-hook-form";
import useAuth from "../hooks/useAuth";
import type { GameDetails } from "../types/game.types";
import type { EditForm } from "../types/form.types";
import { createVenue, getVenues, updateGame, type VenueOption } from "../service/gameService";
import { LEVELS, toDateVal, toTimeVal } from "../utils/gameFormat";
import { errClass, inputClass, labelClass, pillClass } from "../style/formClasses";

const Field = ({ label, error, className = "", children }: { label: string; error?: FieldError; className?: string; children: ReactNode }) => (
    <label className={`${labelClass} ${className}`}>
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
    <fieldset>
        <legend className="mb-3 text-lg font-bold">{legend}</legend>
        <div className="flex flex-wrap gap-3">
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
    const [venues, setVenues] = useState<VenueOption[]>([]);
    const [saveError, setSaveError] = useState<string | null>(null);

    const minSpots = Math.max(1, game.game_participants.length - 1);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<EditForm>({
        defaultValues: {
            form: game.form,
            venueId: game.venue_id ?? "",
            customVenueName: "",
            customCity: "",
            date: toDateVal(game.starts_at),
            startTime: toTimeVal(game.starts_at),
            endTime: toTimeVal(game.ends_at),
            spots: Math.max(1, game.max_players - 1),
            level: game.level,
            organizerName: game.organizer_name ?? "",
            about: game.about ?? "",
        },
    });

    const isCustom = watch("venueId") === "__custom__";
    const startTime = watch("startTime");

    useEffect(() => {
        let cancelled = false;
        const city = profile?.city;
        getVenues().then((data) => {
            if (cancelled) return;
            const list = Array.isArray(data) ? data : [];
            setVenues([...list.filter((v) => v.city === city), ...list.filter((v) => v.city !== city)]);
        });
        return () => {
            cancelled = true;
        };
    }, [profile?.city]);

    const onSubmit: SubmitHandler<EditForm> = async (data) => {
        setSaveError(null);

        let venueId = data.venueId || game.venue_id;
        if (data.venueId === "__custom__") {
            const city = data.customCity.trim();
            const { id: createdId, error } = await createVenue({ name: data.customVenueName.trim(), area: city, city });
            if (error || !createdId) {
                setSaveError(error?.message ?? "Kunde inte spara den egna platsen.");
                return;
            }
            venueId = createdId;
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

    return (
        <div className="mx-auto max-w-6xl min-w-0 px-6 pt-8 sm:px-8">
            <div className="rounded-[28px] border border-[#2A3655] bg-[#172241] p-7 shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:p-10">
                <h2 className="mb-6 text-2xl font-extrabold">Redigera spelet</h2>
                {saveError && <p className="mb-6 rounded-2xl bg-red-500/15 p-4 font-semibold text-red-300">{saveError}</p>}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-7" noValidate>
                    <RadioPills legend="Spelform" options={FORMS} registration={register("form")} />

                    <div className="flex flex-col gap-3">
                        <Field label="Plats" error={errors.venueId}>
                            <select className={inputClass(!!errors.venueId)} {...register("venueId", { required: "Välj en plats" })}>
                                <option value="">Välj plats …</option>
                                {[...new Set(venues.map((v) => v.city))].map((city) => (
                                    <optgroup key={city} label={city}>
                                        {venues
                                            .filter((v) => v.city === city)
                                            .map((v) => (
                                                <option key={v.id} value={v.id}>
                                                    {v.name}, {v.area}
                                                </option>
                                            ))}
                                    </optgroup>
                                ))}
                                <option value="__custom__">Annan plats (skriv själv) …</option>
                            </select>
                        </Field>

                        {isCustom && (
                            <div className="mt-1 grid gap-4 rounded-2xl border border-[#2A3655] bg-[#131C36] p-4 sm:grid-cols-2">
                                <Field label="Bana / plats" error={errors.customVenueName}>
                                    <input
                                        placeholder="T.ex. Hammarbyhallen, bana 2"
                                        className={inputClass(!!errors.customVenueName)}
                                        {...register("customVenueName", { validate: (v) => v.trim().length > 0 || "Skriv in en plats" })}
                                    />
                                </Field>
                                <Field label="Ort" error={errors.customCity}>
                                    <input
                                        placeholder="T.ex. Eskilstuna"
                                        className={inputClass(!!errors.customCity)}
                                        {...register("customCity", { validate: (v) => v.trim().length > 0 || "Skriv in en ort" })}
                                    />
                                </Field>
                            </div>
                        )}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-3">
                        <Field label="Datum" error={errors.date} className="sm:col-span-3">
                            <input type="date" className={inputClass(!!errors.date)} {...register("date", { required: "Välj ett datum" })} />
                        </Field>
                        <Field label="Start" error={errors.startTime}>
                            <input type="time" className={inputClass(!!errors.startTime)} {...register("startTime", { required: "Välj starttid" })} />
                        </Field>
                        <Field label="Slut" error={errors.endTime}>
                            <input
                                type="time"
                                className={inputClass(!!errors.endTime)}
                                {...register("endTime", {
                                    required: "Välj sluttid",
                                    validate: (v) => v > startTime || "Sluttiden måste vara efter starttiden",
                                })}
                            />
                        </Field>
                        <Field label="Lediga platser" error={errors.spots}>
                            <input
                                type="number"
                                min={minSpots}
                                max={11}
                                className={inputClass(!!errors.spots)}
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
                            <input placeholder="T.ex. Kanalhallen" className={inputClass()} {...register("organizerName")} />
                        </Field>
                    )}

                    <Field label="Om spelet (valfritt)">
                        <textarea rows={4} maxLength={400} className={inputClass() + " h-auto py-4"} {...register("about")} />
                    </Field>

                    <div className="flex flex-col-reverse gap-3 border-t border-[#2A3655] pt-6 sm:flex-row sm:items-center sm:justify-between">
                        <button type="button" onClick={onCancel} className="text-center font-bold text-[#A3AEC4] hover:text-white">
                            Avbryt
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-14 rounded-full bg-ball px-8 text-lg font-extrabold text-navy transition hover:brightness-105 disabled:opacity-60"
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