import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { supabase } from "../lib/supabaseClient";
import type { CreateGameFormData } from "../types/form.types";
import { createGame, createVenue, getVenues } from "../service/gameService";
import { pillClass } from "../style/formClasses";

type Venue = { id: string; name: string; area: string; city: string };

const todayString = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const TIME_OPTIONS = Array.from({ length: 36 }, (_, i) => {
    const totalMinutes = (6 + Math.floor(i / 2)) * 60 + (i % 2) * 30;
    const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const minutes = String(totalMinutes % 60).padStart(2, "0");
    return `${hours}:${minutes}`;
});

const formatCityName = (raw: string) =>
    raw
        .trim()
        .replace(/\s+/g, " ")
        .split(" ")
        .map((part) => (part ? part[0].toLocaleUpperCase("sv-SE") + part.slice(1).toLocaleLowerCase("sv-SE") : ""))
        .join(" ");

const CreateGamePage = () => {
    const { currentUser, profile, role } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const urlVenueId = searchParams.get("venue")?.trim() || "";
    const urlCity = searchParams.get("city")?.trim() || "";
    const preferredCity = urlCity ? formatCityName(urlCity) : profile?.city?.trim() || "";
    const preferredCityKey = preferredCity.toLocaleLowerCase("sv-SE");

    const [venues, setVenues] = useState<Venue[]>([]);
    const [hasLoadedVenues, setHasLoadedVenues] = useState(false);
    const [knownCities, setKnownCities] = useState<string[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const hasInitializedParamRef = useRef(false);

    const handleClose = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate("/");
        }
    };

    const {
        control,
        handleSubmit,
        register,
        setValue,
        getValues,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<CreateGameFormData>({
        defaultValues: {
            venueId: "",
            date: todayString(),
            startTime: "18:00",
            endTime: "19:30",
            level: profile?.level ?? "nyb",
            form: "Dubbel",
            spots: 3,
            about: "",
            organizerName: "",
            customVenueName: "",
            customCity: preferredCity,
        },
    });

    // Hämta platser och befintliga orter. Platserna i vald/egen ort hamnar först.
    useEffect(() => {
        let cancelled = false;

        getVenues().then((data) => {
            if (cancelled) return;
            const list = Array.isArray(data) ? data : [];
            const matchedById = urlVenueId ? list.find((v) => v.id === urlVenueId) : undefined;
            const effectiveCityKey = matchedById ? matchedById.city.trim().toLocaleLowerCase("sv-SE") : preferredCityKey;
            const effectiveCityLabel = matchedById ? matchedById.city.trim() : preferredCity;

            const matchingVenues = effectiveCityKey ? list.filter((v) => v.city.trim().toLocaleLowerCase("sv-SE") === effectiveCityKey) : [];
            const otherVenues = effectiveCityKey ? list.filter((v) => v.city.trim().toLocaleLowerCase("sv-SE") !== effectiveCityKey) : list;

            const orderedVenues = [...matchingVenues, ...otherVenues];
            setVenues(orderedVenues);

            if ((urlVenueId || urlCity) && !hasInitializedParamRef.current) {
                hasInitializedParamRef.current = true;
                const currentValues = getValues();

                if (matchedById) {
                    reset(
                        {
                            ...currentValues,
                            venueId: matchedById.id,
                            customCity: effectiveCityLabel,
                        },
                        { keepDefaultValues: true },
                    );
                } else if (matchingVenues.length > 0) {
                    reset(
                        {
                            ...currentValues,
                            venueId: matchingVenues[0].id,
                            customCity: effectiveCityLabel,
                        },
                        { keepDefaultValues: true },
                    );
                } else {
                    reset(
                        {
                            ...currentValues,
                            venueId: "__custom__",
                            customCity: effectiveCityLabel,
                        },
                        { keepDefaultValues: true },
                    );
                }
            }

            setHasLoadedVenues(true);
        });

        supabase
            .from("cities")
            .select("name")
            .then(({ data }) => {
                if (!cancelled && data) {
                    setKnownCities(data.map((c) => c.name.trim()).filter(Boolean));
                }
            });

        return () => {
            cancelled = true;
        };
    }, [getValues, preferredCity, preferredCityKey, reset, urlCity, urlVenueId]);

    // Singel = 1 ledig plats, Dubbel = 3 som standard
    const form = useWatch({ control, name: "form" });
    const isInitialFormMountRef = useRef(true);
    useEffect(() => {
        if (isInitialFormMountRef.current) {
            isInitialFormMountRef.current = false;
            return;
        }
        setValue("spots", form === "Singel" ? 1 : 3);
    }, [form, setValue]);

    const selectedVenueId = useWatch({ control, name: "venueId" });
    const isCustomVenue = selectedVenueId === "__custom__";
    const date = useWatch({ control, name: "date" });
    const startTime = useWatch({ control, name: "startTime" });

    // Om användaren väljer egen bana/ort och kommer från en specifik ort, fyll i orten om fältet är tomt
    useEffect(() => {
        if (isCustomVenue && preferredCity && !getValues("customCity")?.trim()) {
            setValue("customCity", preferredCity, { shouldDirty: false, shouldTouch: false });
        }
    }, [isCustomVenue, preferredCity, getValues, setValue]);

    // Gruppera platser per ort utan skiftläges- eller blankstegsdubbletter
    const cityMap = new Map<string, { label: string; venues: Venue[] }>();
    for (const venue of venues) {
        const cleanCity = venue.city.trim();
        const key = cleanCity.toLocaleLowerCase("sv-SE");
        const group = cityMap.get(key) ?? { label: cleanCity, venues: [] };
        group.venues.push(venue);
        cityMap.set(key, group);
    }
    const cityGroups = Array.from(cityMap.values());

    const onCreate: SubmitHandler<CreateGameFormData> = async (data) => {
        if (!currentUser) {
            setErrorMessage("Du måste vara inloggad för att skapa ett spel.");
            return;
        }
        setErrorMessage(null);

        let resolvedVenueId = data.venueId;

        if (data.venueId === "__custom__") {
            const customName = data.customVenueName?.trim() ?? "";
            const formattedInputCity = formatCityName(data.customCity || preferredCity || "");
            const cityKey = formattedInputCity.toLocaleLowerCase("sv-SE");

            const matchedExistingCity =
                knownCities.find((c) => c.toLocaleLowerCase("sv-SE") === cityKey) ?? cityMap.get(cityKey)?.label ?? formattedInputCity;

            const { id: createdVenueId, error: venueError } = await createVenue({
                name: customName,
                area: matchedExistingCity,
                city: matchedExistingCity,
            });

            if (venueError || !createdVenueId) {
                setErrorMessage(venueError?.message ?? "Kunde inte spara den egna platsen.");
                return;
            }

            resolvedVenueId = createdVenueId;
        }

        const start = new Date(`${data.date}T${data.startTime}`);
        const end = new Date(`${data.date}T${data.endTime}`);

        const { id, error } = await createGame({
            venue_id: resolvedVenueId,
            organizer_id: currentUser.id,
            organizer_name: role === "admin" && data.organizerName.trim() ? data.organizerName.trim() : null,
            starts_at: start.toISOString(),
            ends_at: end.toISOString(),
            level: data.level ?? "nyb",
            form: data.form ?? "Dubbel",
            max_players: Number(data.spots) + 1,
            about: data.about.trim() || null,
        });

        if (error || !id) {
            setErrorMessage(error?.message ?? "Spelet kunde inte skapas.");
            return;
        }

        navigate(`/games/${id}`);
    };

    const inputClass = (hasError: boolean) =>
        "h-14 w-full rounded-2xl border bg-[#1E2A47] px-5 text-lg text-white placeholder:text-[#A3AEC4] " +
        "outline-none transition focus:border-[#8AB0E3] focus:ring-4 focus:ring-[#8AB0E3]/25 [color-scheme:dark] " +
        (hasError ? "border-red-400" : "border-[#2A3655]");
    const selectClass = (hasError: boolean) => inputClass(hasError) + " cursor-pointer appearance-none pr-12";
    const labelClass = "flex flex-col gap-3 text-lg font-bold text-white";
    const errorClass = "text-base font-medium text-red-300";

    const levels = [
        { value: "nyb", label: "Nybörjare" },
        { value: "med", label: "Medel" },
        { value: "avc", label: "Avancerad" },
        { value: "alla", label: "Alla nivåer" },
    ];

    const chevronSvg = (
        <svg
            className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/75"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M6 8l4 4 4-4" />
        </svg>
    );

    return (
        <div className="-mx-4 -mt-6 min-h-screen bg-[#0F1830] px-4 pb-16 pt-10 text-white sm:-mx-6 lg:-mx-8">
            <div className="mx-auto max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Skapa ett spel</h1>
                    <p className="mt-3 text-lg text-[#A3AEC4]">Fyll i det viktigaste, så kan andra på din nivå gå med.</p>
                </div>

                <div className="relative rounded-[28px] border border-[#2A3655] bg-[#172241] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:p-10">
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Stäng formulär"
                        className="absolute right-6 top-6 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#2A3655] bg-[#1E2A47] text-base font-bold text-white/80 transition hover:border-[#A3AEC4] hover:text-white"
                    >
                        ✕
                    </button>

                    {errorMessage && <p className="mb-6 rounded-2xl bg-red-500/15 p-4 font-semibold text-red-300">{errorMessage}</p>}

                    <form onSubmit={handleSubmit(onCreate)} className="flex flex-col gap-7" noValidate>
                        {/* Spelform */}
                        <fieldset>
                            <legend className="mb-3 text-lg font-bold">Spelform</legend>
                            <div className="flex flex-wrap gap-3">
                                {["Dubbel", "Singel"].map((f) => (
                                    <label key={f} className="cursor-pointer">
                                        <input type="radio" value={f} className="peer sr-only" {...register("form")} />
                                        <span className={pillClass}>{f}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        {/* Plats, grupperad per ort + möjlighet att skriva egen */}
                        <div className="flex flex-col gap-3">
                            <span className="text-lg font-bold text-white">Plats</span>
                            <div className="relative w-full">
                                <select
                                    aria-label="Plats"
                                    disabled={!hasLoadedVenues}
                                    className={selectClass(!!errors.venueId) + " disabled:cursor-not-allowed disabled:opacity-60"}
                                    {...register("venueId", { required: "Välj en plats" })}
                                >
                                    <option value="">{!hasLoadedVenues ? "Hämtar platser …" : "Välj plats …"}</option>
                                    <option value="__custom__">＋ Ny bana eller ort (skriv själv)</option>
                                    {cityGroups.map((group) => (
                                        <optgroup key={group.label} label={group.label}>
                                            {group.venues.map((v) => (
                                                <option key={v.id} value={v.id}>
                                                    {v.name}, {v.area}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                                </select>
                                {chevronSvg}
                            </div>
                            {errors.venueId && <span className={errorClass}>{errors.venueId.message}</span>}

                            {isCustomVenue && (
                                <div className="mt-1 grid gap-4 rounded-2xl border border-[#2A3655] bg-[#131C36] p-4 sm:grid-cols-2">
                                    <label className={labelClass}>
                                        Bana / plats
                                        <input
                                            type="text"
                                            placeholder="T.ex. Hammarbyhallen, bana 2"
                                            className={inputClass(!!errors.customVenueName)}
                                            {...register("customVenueName", {
                                                validate: (val) => !isCustomVenue || (val && val.trim().length > 0) || "Skriv in en plats",
                                            })}
                                        />
                                        {errors.customVenueName && <span className={errorClass}>{errors.customVenueName.message}</span>}
                                    </label>

                                    <label className={labelClass}>
                                        Ort
                                        <input
                                            type="text"
                                            placeholder="T.ex. Eskilstuna"
                                            className={inputClass(!!errors.customCity)}
                                            {...register("customCity", {
                                                validate: (val) => !isCustomVenue || (val && val.trim().length > 0) || "Skriv in en ort",
                                            })}
                                        />
                                        {errors.customCity && <span className={errorClass}>{errors.customCity.message}</span>}
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Datum och tider */}
                        <div className="grid gap-5 sm:grid-cols-3">
                            <label className={labelClass + " sm:col-span-3"}>
                                Datum
                                <input
                                    type="date"
                                    min={todayString()}
                                    className={inputClass(!!errors.date)}
                                    {...register("date", { required: "Välj ett datum" })}
                                />
                                {errors.date && <span className={errorClass}>{errors.date.message}</span>}
                            </label>

                            <div className={labelClass}>
                                <label htmlFor="start-time">Start</label>
                                <div className="relative w-full">
                                    <select
                                        id="start-time"
                                        className={selectClass(!!errors.startTime)}
                                        {...register("startTime", {
                                            required: "Välj starttid",
                                            validate: (value) => new Date(`${date}T${value}`) > new Date() || "Starttiden har redan passerat",
                                        })}
                                    >
                                        {TIME_OPTIONS.map((t) => (
                                            <option key={t} value={t}>
                                                {t}
                                            </option>
                                        ))}
                                    </select>
                                    {chevronSvg}
                                </div>
                                {errors.startTime && <span className={errorClass}>{errors.startTime.message}</span>}
                            </div>

                            <div className={labelClass}>
                                <label htmlFor="end-time">Slut</label>
                                <div className="relative w-full">
                                    <select
                                        id="end-time"
                                        className={selectClass(!!errors.endTime)}
                                        {...register("endTime", {
                                            required: "Välj sluttid",
                                            validate: (value) => value > startTime || "Sluttiden måste vara efter starttiden",
                                        })}
                                    >
                                        {TIME_OPTIONS.map((t) => (
                                            <option key={t} value={t}>
                                                {t}
                                            </option>
                                        ))}
                                    </select>
                                    {chevronSvg}
                                </div>
                                {errors.endTime && <span className={errorClass}>{errors.endTime.message}</span>}
                            </div>

                            <label className={labelClass}>
                                Lediga platser
                                <input
                                    type="number"
                                    min={1}
                                    max={11}
                                    className={inputClass(!!errors.spots)}
                                    {...register("spots", {
                                        valueAsNumber: true,
                                        min: { value: 1, message: "Minst 1" },
                                        max: { value: 11, message: "Högst 11" },
                                    })}
                                />
                                {errors.spots && <span className={errorClass}>{errors.spots.message}</span>}
                            </label>
                        </div>

                        {/* Nivå */}
                        <fieldset>
                            <legend className="mb-3 text-lg font-bold">Nivå</legend>
                            <div className="flex flex-wrap gap-3">
                                {levels.map((l) => (
                                    <label key={l.value} className="cursor-pointer">
                                        <input type="radio" value={l.value} className="peer sr-only" {...register("level")} />
                                        <span className={pillClass}>{l.label}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        {/* Arrangör, bara för admin */}
                        {role === "admin" && (
                            <label className={labelClass}>
                                Arrangör (bara för admin, valfritt)
                                <input placeholder="T.ex. Kanalhallen" className={inputClass(false)} {...register("organizerName")} />
                            </label>
                        )}

                        {/* Om spelet */}
                        <label className={labelClass}>
                            Om spelet (valfritt)
                            <textarea
                                rows={4}
                                maxLength={400}
                                placeholder="T.ex. Avslappnat dubbelspel, rack finns att låna."
                                className={inputClass(false) + " h-auto py-4"}
                                {...register("about")}
                            />
                        </label>

                        {/* Knappar */}
                        <div className="flex flex-col-reverse gap-3 border-t border-[#2A3655] pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <Link to="/" className="text-center font-bold text-[#A3AEC4] hover:text-white">
                                Avbryt
                            </Link>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-14 rounded-2xl bg-ball px-10 text-xl font-extrabold text-navy transition hover:brightness-105 disabled:opacity-60"
                            >
                                {isSubmitting ? "Publicerar …" : "Publicera spel"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CreateGamePage;
