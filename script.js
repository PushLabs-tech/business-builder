"use strict";

/*
============================================================
BUSINESS BUILDER — GREAT REVAMP
============================================================

The core idea has changed:

Business Builder does not assume the user is making a
traditional "business".

The user describes what they want to build.

Business Builder then:
1. Understands the project
2. Identifies the project type
3. Extracts the vision
4. Builds a custom blueprint
5. Generates a project-specific workflow
6. Creates tasks, tools, resources and milestones
7. Stores project memory
8. Determines the next best action
9. Adapts the plan when new evidence arrives

Existing systems are preserved:
- Supabase authentication
- User profiles
- AI credits
- Saved opportunities/projects
- Businesses/projects
- Checklists
- Tasks
- Milestones
- Resources
- Notes
- AI Co-Founder
- Workspace Problem Solver
- Reduced motion
============================================================
*/


/* =========================================================
   CONFIG
========================================================= */

const SUPABASE_URL =
    "https://yqhsnktcfnwrjhrokmht.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_tmucuDSmWK0bUWIi9BUggA_5ydIEClk";


    const AI_WORKER_URL =
    "https://business-builder-ai-worker-production.up.railway.app";


const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );


/* =========================================================
   APPLICATION STATE
========================================================= */

const state = {

    /*
    Authentication
    */
    session: null,
    user: null,

    /*
    Profile
    */
    profile: null,

    /*
    Credits
    */
    credits: 0,

    /*
    AI results
    */
    opportunities: [],
    projectAnalysis: null,

    /*
    Saved projects
    */
    savedOpportunities: [],

    /*
    User projects
    */
    businesses: [],

    /*
    Current workspace
    */
    currentBusinessId: null,

    /*
    UI state
    */
    authMode: "login",

    /*
    Prevent duplicate requests
    */
    analysisBusy: false,
    assistantBusy: false,
    problemBusy: false,
    adaptationBusy: false
};


/* =========================================================
   DOM HELPERS
========================================================= */

/**
 * Query one element.
 */
function $(selector, root = document) {

    return root.querySelector(selector);
}


/**
 * Query multiple elements.
 */
function $$(selector, root = document) {

    return [
        ...root.querySelectorAll(selector)
    ];
}


/* =========================================================
   BASIC DATA HELPERS
========================================================= */

function asArray(value) {

    return Array.isArray(value)
        ? value
        : [];
}


function asText(
    value,
    fallback = ""
) {

    const result =
        String(
            value ?? ""
        ).trim();

    return result || fallback;
}


function asNumber(
    value,
    fallback = 0
) {

    const result =
        Number(value);

    return Number.isFinite(result)
        ? result
        : fallback;
}


function splitCommaList(
    value,
    limit = 15
) {

    return String(
        value ?? ""
    )
        .split(",")
        .map(
            item =>
                item.trim()
        )
        .filter(Boolean)
        .slice(
            0,
            limit
        );
}


/**
 * Escapes text before inserting it into HTML.
 */
function escapeHTML(value) {

    return String(
        value ?? ""
    ).replace(
        /[&<>"']/g,
        character => {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        }
    );
}


/**
 * Escapes values used inside HTML attributes.
 */
function escapeAttribute(value) {

    return escapeHTML(
        value
    ).replace(
        /`/g,
        "&#096;"
    );
}


/**
 * Generate a UUID.
 */
function createId() {

    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {

        return crypto.randomUUID();
    }

    return (
        Date.now().toString(36) +
        "-" +
        Math.random()
            .toString(36)
            .slice(2)
    );
}


/**
 * Convert internal project type names into
 * readable labels.
 *
 * Example:
 *
 * software_startup
 * →
 * software startup
 */
function formatProjectType(
    value
) {

    return asText(
        value,
        "project"
    )
        .replaceAll(
            "_",
            " "
        );
}


/* =========================================================
   UI HELPERS
========================================================= */

/**
 * Show a toast notification.
 */
function notify(
    message,
    type = "info"
) {

    const host =
        $("#toastHost");

    if (!host)
        return;


    const toast =
        document.createElement(
            "div"
        );

    toast.className =
        `toast ${type}`;

    toast.textContent =
        message;

    host.appendChild(
        toast
    );


    window.setTimeout(
        () => {

            toast.remove();

        },
        3200
    );
}


/**
 * Put a button into a loading state.
 */
function setButtonLoading(
    button,
    loading,
    loadingText
) {

    if (!button)
        return;


    if (loading) {

        if (
            !button.dataset.originalText
        ) {

            button.dataset.originalText =
                button.textContent;
        }


        button.disabled =
            true;


        button.innerHTML = `
            <span class="spinner"></span>
            ${escapeHTML(
                loadingText
            )}
        `;

    } else {

        button.disabled =
            false;

        button.textContent =
            button.dataset.originalText ||
            loadingText;
    }
}


/**
 * Refresh Lucide icons after dynamic HTML
 * has been inserted.
 */
function refreshIcons() {

    if (
        typeof lucide !==
        "undefined"
    ) {

        lucide.createIcons();
    }
}


/* =========================================================
   AUTHENTICATION
========================================================= */

function openAuth(
    mode = "login"
) {

    state.authMode =
        mode;

    const modal =
        $("#authModal");

    if (!modal)
        return;


    modal.classList.remove(
        "hidden"
    );

    updateAuthUI();


    $("#authMessage")
        .textContent =
        "";


    window.setTimeout(
        () => {

            $("#authEmail")
                ?.focus();

        },
        50
    );
}


function closeAuth() {

    $("#authModal")
        ?.classList
        .add("hidden");


    $("#authForm")
        ?.reset();


    $("#authMessage")
        && (
            $("#authMessage")
                .textContent = ""
        );
}


function updateAuthUI() {

    const signup =
        state.authMode ===
        "signup";


    const title =
        $("#authTitle");

    const subtitle =
        $("#authSubtitle");

    const submit =
        $("#authSubmit");

    const switchButton =
        $("#authSwitch");

    const nameWrap =
        $("#signupNameWrap");


    if (
        !title ||
        !subtitle ||
        !submit ||
        !switchButton ||
        !nameWrap
    ) {

        return;
    }


    if (signup) {

        title.textContent =
            "Create your account";

        subtitle.textContent =
            "Turn an idea into a real project.";

        submit.textContent =
            "Create Account";

        switchButton.textContent =
            "Already have an account? Log in";

        nameWrap.classList.remove(
            "hidden"
        );

    } else {

        title.textContent =
            "Welcome back";

        subtitle.textContent =
            "Continue building your project.";

        submit.textContent =
            "Log In";

        switchButton.textContent =
            "Don't have an account? Sign up";

        nameWrap.classList.add(
            "hidden"
        );
    }
}


/**
 * Handle both login and signup.
 */
async function handleAuth(
    event
) {

    event.preventDefault();


    const email =
        asText(
            $("#authEmail")
                ?.value
        );


    const password =
        $("#authPassword")
            ?.value || "";


    const name =
        asText(
            $("#signupName")
                ?.value
        );


    const message =
        $("#authMessage");


    const button =
        $("#authSubmit");


    if (
        !email ||
        !password
    ) {

        if (message) {

            message.textContent =
                "Please enter your email and password.";
        }

        return;
    }


    button.disabled =
        true;


    message.textContent =
        state.authMode === "signup"
            ? "Creating your account..."
            : "Logging in...";


    try {

        let result;


        if (
            state.authMode ===
            "signup"
        ) {

            result =
                await supabaseClient
                    .auth
                    .signUp({

                        email,

                        password,

                        options: {
                            data: {
                                full_name:
                                    name ||
                                    "Business Builder User"
                            }
                        }

                    });

        } else {

            result =
                await supabaseClient
                    .auth
                    .signInWithPassword({

                        email,

                        password

                    });
        }


        if (
            result.error
        ) {

            throw result.error;
        }


        /*
         * Supabase may require email verification.
         */
        if (
            !result.data?.session
        ) {

            message.textContent =
                "Account created. Check your email to verify your account.";

            return;
        }


        state.session =
            result.data.session;


        state.user =
            result.data.session.user;


        await loadUserData();


        closeAuth();

        updateAuthUIState();


        notify(
            state.authMode ===
                "signup"
                ? "Account created successfully."
                : "Welcome back.",
            "success"
        );


        showPage(
            "discover"
        );


    } catch (error) {

        console.error(
            "Authentication error:",
            error
        );


        let errorMessage =
            error?.message ||
            "Authentication failed.";


        if (
            /invalid login credentials/i
                .test(
                    errorMessage
                )
        ) {

            errorMessage =
                "Incorrect email or password.";
        }


        if (
            /email not confirmed/i
                .test(
                    errorMessage
                )
        ) {

            errorMessage =
                "Please verify your email before logging in.";
        }


        message.textContent =
            errorMessage;


    } finally {

        button.disabled =
            false;

        updateAuthUI();
    }
}


/**
 * Log out the current user.
 */
async function logout() {

    const {
        error
    } =
        await supabaseClient
            .auth
            .signOut();


    if (error) {

        console.error(
            "Logout error:",
            error
        );

        notify(
            "Could not log out.",
            "error"
        );

        return;
    }


    state.session =
        null;

    state.user =
        null;

    state.profile =
        null;

    state.credits =
        0;

    state.businesses =
        [];

    state.opportunities =
        [];

    state.savedOpportunities =
        [];

    state.projectAnalysis =
        null;

    state.currentBusinessId =
        null;


    updateAuthUIState();

    showPage(
        "home"
    );


    notify(
        "Logged out.",
        "success"
    );
}


/* =========================================================
   ERROR HANDLING
========================================================= */

function friendlyError(
    error
) {

    const message =
        error?.message ||
        "Something went wrong.";


    if (
        /insufficient credits/i
            .test(message) ||
        /out of ai credits/i
            .test(message)
    ) {

        return (
            "You don't have enough AI credits."
        );
    }


    if (
        /invalid login credentials/i
            .test(message)
    ) {

        return (
            "Incorrect email or password."
        );
    }


    if (
        /email not confirmed/i
            .test(message)
    ) {

        return (
            "Please verify your email before logging in."
        );
    }


    return message;
}


/* =========================================================
   APP INITIALIZATION
========================================================= */

async function initialize() {

    /*
     * Load the existing Supabase session.
     */
    const {
        data,
        error
    } =
        await supabaseClient
            .auth
            .getSession();


    if (error) {

        console.error(
            "Session loading error:",
            error
        );
    }


    state.session =
        data?.session ||
        null;


    state.user =
        state.session?.user ||
        null;


    updateAuthUIState();


    /*
     * Listen for future authentication changes.
     */
    supabaseClient
        .auth
        .onAuthStateChange(
            async (
                _event,
                session
            ) => {

                state.session =
                    session;

                state.user =
                    session?.user ||
                    null;


                updateAuthUIState();


                if (
                    session
                ) {

                    await loadUserData();
                }
            }
        );


    if (
        state.user
    ) {

        await loadUserData();
    }


    loadPreferences();

    updateDiscoverProgress();

    refreshIcons();
}


/**
 * Update top-bar/login state.
 */
function updateAuthUIState() {

    const loggedIn =
        Boolean(
            state.user
        );


    const accountLabel =
        $("#accountLabel");


    if (accountLabel) {

        accountLabel.textContent =
            loggedIn
                ? "Account"
                : "Log in";
    }


    const creditPill =
        $("#creditPill");


    if (creditPill) {

        creditPill.classList.toggle(
            "hidden",
            !loggedIn
        );
    }


    const creditAmount =
        $("#creditAmount");


    if (creditAmount) {

        creditAmount.textContent =
            loggedIn
                ? String(
                    state.credits ??
                    0
                )
                : "—";
    }


    const homeLoginButton =
        document.querySelector(
            '[data-action="home-login"]'
        );


    if (homeLoginButton) {

        homeLoginButton.textContent =
            loggedIn
                ? "Open Profile"
                : "Log In";
    }
}


/* =========================================================
   PAGE NAVIGATION
========================================================= */

function showPage(
    page
) {

    const protectedPages = [
        "discover",
        "businesses",
        "assistant",
        "profile",
        "settings"
    ];


    if (
        protectedPages.includes(page) &&
        !state.user
    ) {

        openAuth(
            "login"
        );


        notify(
            "Log in to access this section.",
            "warning"
        );


        return;
    }


    $$(".page").forEach(
        section => {

            section.classList.remove(
                "active-page"
            );
        }
    );


    $$(".nav-item").forEach(
        item => {

            item.classList.toggle(
                "active",
                item.dataset.page ===
                page
            );
        }
    );


    const pageElement =
        $(`#page-${page}`);


    pageElement
        ?.classList
        .add(
            "active-page"
        );


    /*
     * Render page-specific content.
     */
    if (
        page ===
        "businesses"
    ) {

        renderBusinessesPage();
    }


    if (
        page ===
        "profile"
    ) {

        renderProfile();
    }


    if (
        page ===
        "assistant"
    ) {

        renderAssistantIntro();
    }


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });


    refreshIcons();
}


/* =========================================================
   PROFILE / DISCOVER DATA
========================================================= */

/**
 * Get the current Discover form.
 *
 * The user's natural-language vision is the
 * primary input for the new system.
 *
 * Everything else is contextual information.
 */
function getDiscoverProfile() {

    return {

        startingBudget:
            asNumber(
                $("#budget")
                    ?.value
            ),


        availableTimePerDay:
            asNumber(
                $("#time")
                    ?.value,
                1
            ),


        skills:
            splitCommaList(
                $("#skills")
                    ?.value
            ),


        interests:
            splitCommaList(
                $("#interests")
                    ?.value
            ),


        vision:
            asText(
                $("#vision")
                    ?.value
            ),


        additionalInfo:
            asText(
                $("#additionalInfo")
                    ?.value
            ),


        preferredBusinessType:
            asText(
                $("#businessType")
                    ?.value,
                "either"
            ),


        experienceLevel:
            asText(
                $("#experience")
                    ?.value,
                "beginner"
            ),


        goal:
            asText(
                $("#goal")
                    ?.value,
                "explore"
            )
    };
}


/**
 * Push saved profile data into Discover.
 */
function applyProfileToDiscoverForm() {

    const profile =
        state.profile;


    if (!profile)
        return;


    if (
        $("#budget")
    ) {

        $("#budget").value =
            String(
                profile.starting_budget ??
                0
            );
    }


    if (
        $("#time")
    ) {

        $("#time").value =
            String(
                profile.available_time_per_day ??
                1
            );
    }


    if (
        $("#skills")
    ) {

        $("#skills").value =
            asArray(
                profile.skills
            ).join(", ");
    }


    if (
        $("#interests")
    ) {

        $("#interests").value =
            asArray(
                profile.interests
            ).join(", ");
    }


    if (
        $("#businessType")
    ) {

        $("#businessType").value =
            profile.preferred_business_type ||
            "either";
    }


    if (
        $("#experience")
    ) {

        $("#experience").value =
            profile.experience_level ||
            "beginner";
    }


    if (
        $("#goal")
    ) {

        $("#goal").value =
            profile.goal ||
            "explore";
    }


    updateDiscoverProgress();
}


/**
 * Save Discover information back into the
 * user's Supabase profile.
 */
async function saveProfileFromDiscover() {

    if (!state.user)
        return;


    const profile =
        getDiscoverProfile();


    const {
        error
    } =
        await supabaseClient
            .from("profiles")
            .update({

                starting_budget:
                    profile.startingBudget,

                available_time_per_day:
                    profile.availableTimePerDay,

                skills:
                    profile.skills,

                interests:
                    profile.interests,

                preferred_business_type:
                    profile.preferredBusinessType,

                experience_level:
                    profile.experienceLevel,

                goal:
                    profile.goal,

                updated_at:
                    new Date()
                        .toISOString()

            })
            .eq(
                "id",
                state.user.id
            );


    if (error)
        throw error;


    state.profile = {

        ...(state.profile || {}),

        starting_budget:
            profile.startingBudget,

        available_time_per_day:
            profile.availableTimePerDay,

        skills:
            profile.skills,

        interests:
            profile.interests,

        preferred_business_type:
            profile.preferredBusinessType,

        experience_level:
            profile.experienceLevel,

        goal:
            profile.goal
    };
}


/* =========================================================
   LOAD USER DATA
========================================================= */

async function loadUserData() {

    if (!state.user)
        return;


    try {

        const [
            profileResult,
            businessesResult,
            savedResult
        ] =
            await Promise.all([

                supabaseClient
                    .from("profiles")
                    .select("*")
                    .eq(
                        "id",
                        state.user.id
                    )
                    .maybeSingle(),


                supabaseClient
                    .from("businesses")
                    .select("*")
                    .eq(
                        "user_id",
                        state.user.id
                    )
                    .order(
                        "updated_at",
                        {
                            ascending:
                                false
                        }
                    ),


                supabaseClient
                    .from(
                        "saved_opportunities"
                    )
                    .select("*")
                    .eq(
                        "user_id",
                        state.user.id
                    )
                    .order(
                        "created_at",
                        {
                            ascending:
                                false
                        }
                    )

            ]);


        if (
            profileResult.error
        ) {

            throw profileResult.error;
        }


        if (
            businessesResult.error
        ) {

            throw businessesResult.error;
        }


        if (
            savedResult.error
        ) {

            throw savedResult.error;
        }


        state.profile =
            profileResult.data ||
            null;


        state.credits =
            asNumber(
                state.profile?.credits
            );


        state.businesses =
            await hydrateBusinesses(
                businessesResult.data ||
                []
            );


        state.savedOpportunities =
            savedResult.data ||
            [];


        applyProfileToDiscoverForm();

        updateAuthUIState();


        /*
         * Keep the currently visible page
         * up to date after refreshing data.
         */
        if (
            $("#page-businesses")
                ?.classList
                .contains(
                    "active-page"
                )
        ) {

            renderBusinessesPage();
        }


        if (
            $("#page-profile")
                ?.classList
                .contains(
                    "active-page"
                )
        ) {

            renderProfile();
        }


    } catch (error) {

        console.error(
            "User data load error:",
            error
        );


        notify(
            "Could not load your account data.",
            "error"
        );
    }
}


/**
 * Load each project's checklist together with
 * the project itself.
 */
async function hydrateBusinesses(
    businesses
) {

    if (
        !businesses.length
    ) {

        return [];
    }


    const businessIds =
        businesses.map(
            business =>
                String(
                    business.id
                )
        );


    const {
        data: checklists,
        error
    } =
        await supabaseClient
            .from("checklists")
            .select(`
                id,
                business_id,
                title,
                description,
                completed,
                updated_at,

                checklist_items (
                    id,
                    title,
                    description,
                    position,
                    completed,
                    stage,
                    priority,
                    status,
                    estimated_minutes,
                    resources,
                    notes,
                    dependency_item_id,
                    completed_at
                )
            `)
            .in(
                "business_id",
                businessIds
            )
            .order(
                "position",
                {
                    referencedTable:
                        "checklist_items",
                    ascending:
                        true
                }
            );


    if (error) {

        console.error(
            "Checklist loading error:",
            error
        );
    }


    return businesses.map(
        business => {

            const checklist =
                asArray(
                    checklists
                ).find(
                    item =>
                        String(
                            item.business_id
                        ) ===
                        String(
                            business.id
                        )
                ) || null;


            return {

                ...business,

                checklist

            };
        }
    );
}


/* =========================================================
   DISCOVER FORM PROGRESS
========================================================= */

function updateDiscoverProgress() {

    const fields = [

        "#budget",

        "#time",

        "#skills",

        "#interests",

        "#vision",

        "#additionalInfo",

        "#businessType",

        "#experience",

        "#goal"

    ];


    const filled =
        fields.filter(
            selector => {

                const element =
                    $(selector);

                return (
                    element &&
                    asText(
                        element.value
                    )
                );
            }
        ).length;


    const percentage =
        Math.round(
            filled /
            fields.length *
            100
        );


    if (
        $("#formProgressText")
    ) {

        $("#formProgressText")
            .textContent =
            `${percentage}%`;
    }


    if (
        $("#formProgressBar")
    ) {

        $("#formProgressBar")
            .style.width =
            `${percentage}%`;
    }
}


/* =========================================================
   AI REQUEST
========================================================= */

const AI_WORKER_URL =
    "https://business-builder-ai-worker-production.up.railway.app";


async function aiRequest(
    action,
    payload = {}
) {

    if (!state.user) {

        throw new Error(
            "You must be logged in."
        );
    }


    const {
        data,
        error
    } =
        await supabaseClient
            .auth
            .getSession();


    if (error) {

        throw error;
    }


    const session =
        data?.session;


    if (
        !session?.access_token
    ) {

        throw new Error(
            "Your login session has expired. Please log in again."
        );
    }


    /* =====================================================
       START AI JOB
    ===================================================== */

    let startResponse;


    try {

        startResponse =
            await fetch(
                `${AI_WORKER_URL}/ai/start`,
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${session.access_token}`
                    },

                    body:
                        JSON.stringify({
                            action,
                            ...payload
                        })
                }
            );

    } catch (
        networkError
    ) {

        console.error(
            "AI worker connection error:",
            networkError
        );

        throw new Error(
            "Could not connect to the Business Builder AI worker."
        );
    }


    const startRaw =
        await startResponse.text();


    let startData =
        null;


    try {

        startData =
            startRaw
                ? JSON.parse(
                    startRaw
                )
                : null;

    } catch {

        console.error(
            "AI worker returned invalid JSON:",
            startRaw
        );

        throw new Error(
            "The AI worker returned an invalid response."
        );
    }


    if (
        !startResponse.ok
    ) {

        const serverMessage =
            startData
                ?.error
                ?.message ||
            `AI worker error (${startResponse.status}).`;


        if (
            startResponse.status ===
            402
        ) {

            openPlans();

            throw new Error(
                "You don't have enough AI credits."
            );
        }


        if (
            startResponse.status ===
            401
        ) {

            throw new Error(
                "Your login session is invalid. Please log in again."
            );
        }


        throw new Error(
            serverMessage
        );
    }


    if (
        typeof startData
            ?.creditsRemaining ===
        "number"
    ) {

        state.credits =
            startData.creditsRemaining;

        updateAuthUIState();
    }


    /*
     * Worker can theoretically return
     * an immediate result.
     */

    if (
        !startData?.pending
    ) {

        return startData;
    }


    const jobId =
        startData.jobId ||
        startData.requestId;


    if (!jobId) {

        throw new Error(
            "The AI worker started the job but did not return a job ID."
        );
    }


    notify(
        "AI is working on your project...",
        "info"
    );


    /* =====================================================
       POLL
    ===================================================== */

    const MAX_POLLS =
        180;


    for (
        let attempt = 0;
        attempt < MAX_POLLS;
        attempt++
    ) {

        await new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    2000
                )
        );


        let statusResponse;


        try {

            statusResponse =
                await fetch(
                    `${AI_WORKER_URL}/ai/status/${encodeURIComponent(jobId)}`,
                    {

                        method:
                            "GET",

                        headers: {

                            "Authorization":
                                `Bearer ${session.access_token}`
                        }
                    }
                );

        } catch (
            pollError
        ) {

            console.warn(
                "AI status request failed:",
                pollError
            );

            continue;
        }


        const statusRaw =
            await statusResponse.text();


        let statusData =
            null;


        try {

            statusData =
                statusRaw
                    ? JSON.parse(
                        statusRaw
                    )
                    : null;

        } catch {

            console.warn(
                "AI status returned invalid JSON:",
                statusRaw
            );

            continue;
        }


        if (
            !statusResponse.ok
        ) {

            throw new Error(
                statusData
                    ?.error
                    ?.message ||
                `AI worker error (${statusResponse.status}).`
            );
        }


        /*
         * Job is still running.
         */

        if (
            statusData?.pending
        ) {

            continue;
        }


        /*
         * Update credits.
         */

        if (
            typeof statusData
                ?.creditsRemaining ===
            "number"
        ) {

            state.credits =
                statusData
                    .creditsRemaining;

            updateAuthUIState();
        }


        /*
         * Finished.
         */

        notify(
            "AI analysis complete.",
            "success"
        );


        return statusData;
    }


    throw new Error(
        "The AI job is taking longer than expected. Check My Projects again shortly."
    );
}


/* =========================================================
   PROJECT ANALYSIS
========================================================= */

    /* =====================================================
       POLL JOB
    ===================================================== */

    const MAX_POLLS =
        180;


    for (
        let attempt = 0;
        attempt < MAX_POLLS;
        attempt++
    ) {

        await new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    2000
                )
        );


        let response;


        try {

            response =
                await fetch(
                    `${AI_WORKER_URL}/ai/status/${encodeURIComponent(jobId)}`,
                    {

                        method:
                            "GET",

                        headers: {

                            "Authorization":
                                `Bearer ${session.access_token}`
                        }
                    }
                );

        } catch (
            error
        ) {

            console.warn(
                "AI status request failed:",
                error
            );

            continue;
        }


        const raw =
            await response.text();


        let data =
            null;


        try {

            data =
                raw
                    ? JSON.parse(
                        raw
                    )
                    : null;

        } catch {

            console.warn(
                "AI status returned invalid JSON."
            );

            continue;
        }


        if (
            !response.ok
        ) {

            throw new Error(
                data
                    ?.error
                    ?.message ||
                `AI worker error (${response.status}).`
            );
        }


        /*
         * Still working.
         */
        if (
            data?.pending
        ) {

            continue;
        }


        /*
         * Update credits if supplied.
         */
        if (
            typeof data
                ?.creditsRemaining ===
            "number"
        ) {

            state.credits =
                data
                    .creditsRemaining;

            updateAuthUIState();
        }


        notify(
            "AI analysis complete.",
            "success"
        );


        return data;
    }


    throw new Error(
        "The AI job is taking longer than expected. Check My Projects again shortly."
    );
}
    /*
     * =====================================================
     * START
     * =====================================================
     */

    const started =
        await request(
            action,
            payload
        );


    /*
     * Some future/simple endpoint may still
     * return immediately.
     */

    if (
        !started?.pending
    ) {

        if (
            typeof started
                ?.creditsRemaining ===
            "number"
        ) {

            state.credits =
                started.creditsRemaining;

            updateAuthUIState();
        }

        return started;
    }


    const jobId =
        started.jobId;


    if (!jobId) {

        throw new Error(
            "The AI job was created without a job ID."
        );
    }


    notify(
        "Business Builder is working on it...",
        "info"
    );


    /*
     * =====================================================
     * POLL
     * =====================================================
     */

    const maxAttempts =
        180;


    for (
        let attempt = 0;
        attempt < maxAttempts;
        attempt++
    ) {

        await new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    2000
                )
        );


        const result =
            await request(
                "ai_status",
                {
                    jobId
                }
            );


        if (
            result.status ===
                "queued" ||
            result.status ===
                "running"
        ) {

            continue;
        }


        /*
         * Background job failed.
         */

        if (
            result.status ===
            "failed"
        ) {

            throw new Error(
                result.error ||
                "The AI job failed."
            );
        }


        /*
         * Completed.
         */

        if (
            result.status ===
            "completed"
        ) {

            notify(
                "AI analysis complete.",
                "success"
            );


            return {
                ok:
                    true,

                ...(result.result ||
                    {})
            };
        }
    }


    throw new Error(
        "The AI is taking longer than expected. Check My Projects shortly."
    );


/* =========================================================
   PROJECT ANALYSIS
========================================================= */

/**
 * Start the Great Revamp analysis.
 *
 * Important:
 * Skills and interests are contextual now.
 * The natural-language "vision" is the required
 * primary input.
 */
async function analyzeProject(
    event
) {

    event.preventDefault();


    if (!state.user) {

        openAuth(
            "login"
        );

        return;
    }


    if (
        state.analysisBusy
    ) {

        return;
    }


    const profile =
        getDiscoverProfile();


    if (
        !profile.vision
    ) {

        notify(
            "Tell us what you want to build first.",
            "warning"
        );


        $("#vision")
            ?.focus();


        return;
    }


    state.analysisBusy =
        true;


    const button =
        $("#analyzeButton");


    setButtonLoading(
        button,
        true,
        "Understanding your idea..."
    );


    renderAnalysisLoading();


    try {

        /*
         * Keep the profile synchronized.
         */
        await saveProfileFromDiscover();


        /*
         * Ask the AI to understand the project.
         */
        const result =
            await aiRequest(
                "analyze",
                {
                    profile
                }
            );


        if (
            result?.insufficientCredits
        ) {

            return;
        }


        /*
         * The new backend returns one analysis object.
         */
        state.projectAnalysis =
            result.analysis ||
            null;


        if (
            !state.projectAnalysis
        ) {

            throw new Error(
                "The AI did not return a project blueprint."
            );
        }


        const project =
            state.projectAnalysis.project ||
            {};


        /*
         * Keep the existing opportunity system alive
         * as a compatibility layer.
         *
         * Internally, this now represents the user's
         * analyzed project rather than a generic idea.
         */
        state.opportunities = [

            {

                opportunityKey:
                    createId(),

                title:
                    project.name ||
                    "My Project",

                summary:
                    project.description ||
                    profile.vision,

                project,

                analysis:
                    state.projectAnalysis

            }

        ];


        renderProjectAnalysis();


        notify(
            "Your custom blueprint is ready.",
            "success"
        );


    } catch (error) {

        console.error(
            "Project analysis error:",
            error
        );


        renderAnalysisError(
            friendlyError(
                error
            )
        );


    } finally {

        state.analysisBusy =
            false;


        setButtonLoading(
            button,
            false,
            "Understand & Build My Blueprint"
        );


        refreshIcons();
    }
}


/**
 * The HTML currently submits to analyzeOpportunities.
 *
 * Keep this alias so the existing form connection
 * continues to work without changing the HTML.
 */
const analyzeOpportunities =
    analyzeProject;


/* =========================================================
   ANALYSIS LOADING / ERROR UI
========================================================= */

function renderAnalysisLoading() {

    const results =
        $("#discoverResults");


    if (
        results
    ) {

        results.classList.remove(
            "hidden"
        );
    }


    if (
        $("#resultCount")
    ) {

        $("#resultCount")
            .textContent =
            "Thinking";
    }


    if (
        $("#resultsSubtext")
    ) {

        $("#resultsSubtext")
            .textContent =
            "Business Builder is figuring out what you are actually trying to build.";
    }


    if (
        $("#businessCards")
    ) {

        $("#businessCards")
            .innerHTML = `

                <div class="loading-card">

                    <div class="spinner"></div>

                    <strong>
                        Understanding your project
                    </strong>

                    <span>
                        Identifying the project type,
                        audience, problem, stage,
                        requirements and best workflow...
                    </span>

                </div>

            `;
    }


    results
        ?.scrollIntoView({
            behavior:
                "smooth",
            block:
                "start"
        });
}


function renderAnalysisError(
    message
) {

    $("#discoverResults")
        ?.classList
        .remove(
            "hidden"
        );


    if (
        $("#resultCount")
    ) {

        $("#resultCount")
            .textContent =
            "Error";
    }


    if (
        $("#businessCards")
    ) {

        $("#businessCards")
            .innerHTML = `

                <div class="loading-card">

                    <strong>
                        Analysis unavailable
                    </strong>

                    <span>
                        ${escapeHTML(
                            message
                        )}
                    </span>


                    <div
                        style="
                            margin-top:16px;
                        "
                    >

                        <button
                            class="button primary"
                            data-action="retry-analysis"
                        >
                            Try Again
                        </button>

                    </div>

                </div>

            `;
    }
}


/* =========================================================
   END OF CHUNK 1
========================================================= */
/* =========================================================
   PROJECT ANALYSIS — RESULTS UI
========================================================= */

/**
 * Render the AI's understanding of the project.
 *
 * This replaces the old "list of generic business ideas"
 * with one custom project blueprint.
 */
function renderProjectAnalysis() {

    const analysis =
        state.projectAnalysis;

    if (!analysis) {
        return;
    }


    const project =
        analysis.project || {};

    const vision =
        analysis.vision || {};

    const blueprint =
        analysis.blueprint || {};

    const stages =
        asArray(
            analysis.blueprintStages
        );

    const tasks =
        asArray(
            analysis.tasks
        );

    const tools =
        asArray(
            analysis.tools
        );

    const resources =
        asArray(
            analysis.resources
        );

    const milestones =
        asArray(
            analysis.milestones
        );

    const nextBestAction =
        analysis.nextBestAction || {};


    const results =
        $("#discoverResults");


    if (results) {

        results.classList.remove(
            "hidden"
        );
    }


    if (
        $("#resultCount")
    ) {

        $("#resultCount")
            .textContent =
            "Blueprint ready";
    }


    if (
        $("#resultsSubtext")
    ) {

        $("#resultsSubtext")
            .textContent =
            "Business Builder designed a system specifically around your idea.";
    }


    if (
        !$("#businessCards")
    ) {

        return;
    }


    const firstOpportunity =
        state.opportunities[0];


    $("#businessCards")
        .innerHTML = `

            <article
                class="project-understanding"
            >

                <!-- =========================================
                     PROJECT HEADER
                ========================================== -->

                <div class="project-top">

                    <div>

                        <span class="project-type">

                            ✦

                            ${escapeHTML(
                                formatProjectType(
                                    project.type
                                )
                            )}

                            ${
                                project.subtype
                                    ? `
                                        ·
                                        ${escapeHTML(
                                            formatProjectType(
                                                project.subtype
                                            )
                                        )}
                                    `
                                    : ""
                            }

                        </span>


                        <h3>
                            ${escapeHTML(
                                project.name ||
                                "My Project"
                            )}
                        </h3>


                        <p>
                            ${escapeHTML(
                                project.description ||
                                vision.building ||
                                ""
                            )}
                        </p>

                    </div>


                    <div class="confidence">

                        <span>
                            AI confidence
                        </span>

                        <strong>
                            ${
                                Math.round(
                                    asNumber(
                                        project.confidence,
                                        0.8
                                    ) * 100
                                )
                            }%
                        </strong>

                    </div>

                </div>


                <!-- =========================================
                     CORE PROJECT UNDERSTANDING
                ========================================== -->

                <div class="insight-grid">

                    <div class="insight-card">

                        <span>
                            Who it's for
                        </span>

                        <strong>
                            ${escapeHTML(
                                project.customer ||
                                "Not clear yet"
                            )}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Problem / opportunity
                        </span>

                        <strong>
                            ${escapeHTML(
                                project.problem ||
                                "Needs validation"
                            )}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Current stage
                        </span>

                        <strong>
                            ${escapeHTML(
                                project.stage ||
                                "Idea"
                            )}
                        </strong>

                    </div>

                </div>


                <!-- =========================================
                     VISION
                ========================================== -->

                <div class="section-block">

                    <h4>
                        Vision
                    </h4>


                    <div class="insight-grid">

                        <div class="insight-card">

                            <span>
                                What you're building
                            </span>

                            <strong>
                                ${escapeHTML(
                                    vision.building ||
                                    project.description ||
                                    ""
                                )}
                            </strong>

                        </div>


                        <div class="insight-card">

                            <span>
                                Audience
                            </span>

                            <strong>
                                ${escapeHTML(
                                    vision.audience ||
                                    project.customer ||
                                    "Not defined"
                                )}
                            </strong>

                        </div>


                        <div class="insight-card">

                            <span>
                                Goal
                            </span>

                            <strong>
                                ${escapeHTML(
                                    vision.goal ||
                                    "Define success"
                                )}
                            </strong>

                        </div>

                    </div>

                </div>


                <!-- =========================================
                     BLUEPRINT
                ========================================== -->

                <div class="section-block">

                    <h4>
                        Blueprint
                    </h4>


                    <div class="insight-grid">

                        <div class="insight-card">

                            <span>
                                Project / business model
                            </span>

                            <strong>
                                ${escapeHTML(
                                    blueprint.model ||
                                    "To be refined"
                                )}
                            </strong>

                        </div>


                        <div class="insight-card">

                            <span>
                                Core offer
                            </span>

                            <strong>
                                ${escapeHTML(
                                    blueprint.coreOffer ||
                                    "To be defined"
                                )}
                            </strong>

                        </div>


                        <div class="insight-card">

                            <span>
                                Revenue model
                            </span>

                            <strong>
                                ${escapeHTML(
                                    blueprint.revenueModel ||
                                    "Not decided"
                                )}
                            </strong>

                        </div>


                        <div class="insight-card">

                            <span>
                                Competition
                            </span>

                            <strong>
                                ${escapeHTML(
                                    blueprint.competition ||
                                    "Research required"
                                )}
                            </strong>

                        </div>

                    </div>

                </div>


                <!-- =========================================
                     DEVELOPMENT STAGES
                ========================================== -->

                ${
                    stages.length
                        ? `

                            <div
                                class="section-block"
                            >

                                <h4>
                                    Development path
                                </h4>


                                <div
                                    class="stage-row"
                                >

                                    ${
                                        stages
                                            .map(
                                                (
                                                    stage,
                                                    index
                                                ) => {

                                                    const title =
                                                        typeof stage ===
                                                        "string"

                                                            ? stage

                                                            : (
                                                                stage.title ||
                                                                stage.name ||
                                                                "Stage"
                                                            );

                                                    return `

                                                        <div
                                                            class="stage-chip"
                                                        >

                                                            <span>
                                                                ${
                                                                    index +
                                                                    1
                                                                }
                                                            </span>

                                                            ${escapeHTML(
                                                                title
                                                            )}

                                                        </div>

                                                    `;
                                                }
                                            )
                                            .join("")
                                    }

                                </div>

                            </div>

                        `
                        : ""
                }


                <!-- =========================================
                     FIRST TASKS
                ========================================== -->

                ${
                    tasks.length
                        ? `

                            <div
                                class="section-block"
                            >

                                <h4>
                                    First actions
                                </h4>


                                <div
                                    class="preview-task-grid"
                                >

                                    ${
                                        tasks
                                            .slice(
                                                0,
                                                6
                                            )
                                            .map(
                                                task => `

                                                    <div
                                                        class="preview-task"
                                                    >

                                                        <span
                                                            class="eyebrow"
                                                        >
                                                            ${escapeHTML(
                                                                task.stage ||
                                                                "Current"
                                                            )}
                                                        </span>


                                                        <strong>
                                                            ${escapeHTML(
                                                                task.title ||
                                                                "Task"
                                                            )}
                                                        </strong>


                                                        <p>
                                                            ${escapeHTML(
                                                                task.description ||
                                                                ""
                                                            )}
                                                        </p>

                                                    </div>

                                                `
                                            )
                                            .join("")
                                    }

                                </div>

                            </div>

                        `
                        : ""
                }


                <!-- =========================================
                     TOOLS
                ========================================== -->

                ${
                    tools.length
                        ? `

                            <div
                                class="section-block"
                            >

                                <h4>
                                    Tools
                                </h4>


                                <div
                                    class="tool-preview-grid"
                                >

                                    ${
                                        tools
                                            .slice(
                                                0,
                                                8
                                            )
                                            .map(
                                                tool => `

                                                    <div
                                                        class="tool-preview"
                                                    >

                                                        <strong>
                                                            ${escapeHTML(
                                                                tool.name ||
                                                                tool.title ||
                                                                "Tool"
                                                            )}
                                                        </strong>


                                                        <span>
                                                            ${escapeHTML(
                                                                tool.description ||
                                                                tool.whyNeeded ||
                                                                "Useful for this project."
                                                            )}
                                                        </span>


                                                        ${
                                                            tool.cost
                                                                ? `
                                                                    <small>
                                                                        ${escapeHTML(
                                                                            tool.cost
                                                                        )}
                                                                    </small>
                                                                `
                                                                : ""
                                                        }


                                                        ${
                                                            tool.taskTitle
                                                                ? `
                                                                    <small>
                                                                        For:
                                                                        ${escapeHTML(
                                                                            tool.taskTitle
                                                                        )}
                                                                    </small>
                                                                `
                                                                : ""
                                                        }

                                                    </div>

                                                `
                                            )
                                            .join("")
                                    }

                                </div>

                            </div>

                        `
                        : ""
                }


                <!-- =========================================
                     RESOURCES
                ========================================== -->

                ${
                    resources.length
                        ? `

                            <div
                                class="section-block"
                            >

                                <h4>
                                    Resources
                                </h4>


                                <div
                                    class="resource-list"
                                >

                                    ${
                                        resources
                                            .slice(
                                                0,
                                                6
                                            )
                                            .map(
                                                resource =>
                                                    renderResource(
                                                        resource
                                                    )
                                            )
                                            .join("")
                                    }

                                </div>

                            </div>

                        `
                        : ""
                }


                <!-- =========================================
                     MILESTONES
                ========================================== -->

                ${
                    milestones.length
                        ? `

                            <div
                                class="section-block"
                            >

                                <h4>
                                    Milestones
                                </h4>


                                <div
                                    class="pill-row"
                                >

                                    ${
                                        milestones
                                            .map(
                                                milestone => `

                                                    <span
                                                        class="pill"
                                                    >
                                                        ${escapeHTML(
                                                            milestone.title ||
                                                            milestone.name ||
                                                            ""
                                                        )}
                                                    </span>

                                                `
                                            )
                                            .join("")
                                    }

                                </div>

                            </div>

                        `
                        : ""
                }


                <!-- =========================================
                     NEXT BEST ACTION
                ========================================== -->

                <div
                    class="next-best"
                >

                    <div class="label">

                        ⚡

                        NEXT BEST ACTION

                    </div>


                    <h3>

                        ${escapeHTML(
                            nextBestAction.title ||
                            tasks[0]?.title ||
                            "Start the first task"
                        )}

                    </h3>


                    <p>

                        ${escapeHTML(
                            nextBestAction.why ||
                            nextBestAction.description ||
                            "Business Builder selected the highest-leverage next move based on your current project."
                        )}

                    </p>


                    ${
                        nextBestAction
                            .successLooksLike

                            ? `
                                <p>

                                    <strong>
                                        Success looks like:
                                    </strong>

                                    ${escapeHTML(
                                        nextBestAction
                                            .successLooksLike
                                    )}

                                </p>
                            `
                            : ""
                    }

                </div>


                <!-- =========================================
                     ACTIONS
                ========================================== -->

                <div
                    class="card-actions"
                >

                    ${
                        firstOpportunity

                            ? `

                                <button
                                    class="button primary"
                                    data-action="build-business"
                                    data-id="${escapeAttribute(
                                        firstOpportunity
                                            .opportunityKey
                                    )}"
                                >
                                    Build This Project →

                                </button>


                                <button
                                    class="button secondary"
                                    data-action="save-opportunity"
                                    data-id="${escapeAttribute(
                                        firstOpportunity
                                            .opportunityKey
                                    )}"
                                >
                                    Save

                                </button>

                            `
                            : ""
                    }

                </div>

            </article>

        `;


    refreshIcons();
}


/* =========================================================
   SAVE / LOAD PROJECT IDEAS
========================================================= */

function getOpportunity(
    key
) {

    const current =
        state.opportunities.find(
            opportunity =>
                String(
                    opportunity.opportunityKey
                ) ===
                String(key)
        );


    if (current) {
        return current;
    }


    const saved =
        state.savedOpportunities.find(
            item =>
                String(
                    item.opportunity_key
                ) ===
                String(key)
        );


    return (
        saved?.opportunity_data ||
        null
    );
}


async function saveOpportunity(
    key
) {

    if (!state.user)
        return;


    const opportunity =
        getOpportunity(
            key
        );


    if (!opportunity) {

        notify(
            "This project could not be found.",
            "error"
        );

        return;
    }


    const opportunityKey =
        opportunity.opportunityKey ||
        key;


    const payload = {

        user_id:
            state.user.id,

        opportunity_key:
            opportunityKey,

        title:
            opportunity.title ||
            opportunity.project?.name ||
            "Saved Project",

        summary:
            opportunity.summary ||
            opportunity.project?.description ||
            "",

        opportunity_data:
            opportunity

    };


    try {

        const {
            error
        } =
            await supabaseClient
                .from(
                    "saved_opportunities"
                )
                .upsert(
                    payload,
                    {
                        onConflict:
                            "user_id,opportunity_key"
                    }
                );


        if (error) {
            throw error;
        }


        state.savedOpportunities = [

            payload,

            ...state.savedOpportunities
                .filter(
                    item =>
                        item.opportunity_key !==
                        opportunityKey
                )

        ];


        notify(
            "Project saved.",
            "success"
        );


    } catch (error) {

        console.error(
            "Save project error:",
            error
        );


        notify(
            "Could not save this project.",
            "error"
        );
    }
}


/* =========================================================
   EXPLORE PROJECT
========================================================= */

function exploreOpportunity(
    key
) {

    const opportunity =
        getOpportunity(
            key
        );


    if (!opportunity)
        return;


    $("#opportunityModal")
        ?.remove();


    const analysis =
        opportunity.analysis ||
        state.projectAnalysis ||
        {};


    const project =
        analysis.project ||
        opportunity.project ||
        {};


    const blueprint =
        analysis.blueprint ||
        {};


    const tasks =
        asArray(
            analysis.tasks
        );


    const tools =
        asArray(
            analysis.tools
        );


    const modal =
        document.createElement(
            "div"
        );


    modal.id =
        "opportunityModal";


    modal.className =
        "modal";


    modal.innerHTML = `

        <div
            class="modal-backdrop"
            data-action="close-opportunity"
        ></div>


        <div
            class="auth-card project-modal"
        >

            <button
                class="modal-close"
                data-action="close-opportunity"
                aria-label="Close"
            >
                ×
            </button>


            <span
                class="project-type"
            >
                ${escapeHTML(
                    formatProjectType(
                        project.type
                    )
                )}
            </span>


            <h2>
                ${escapeHTML(
                    project.name ||
                    opportunity.title ||
                    "My Project"
                )}
            </h2>


            <p class="muted">

                ${escapeHTML(
                    project.description ||
                    opportunity.summary ||
                    ""
                )}

            </p>


            <!-- PROJECT FACTS -->

            <div
                class="insight-grid"
                style="margin-top:18px;"
            >

                <div class="insight-card">

                    <span>
                        Customer
                    </span>

                    <strong>
                        ${escapeHTML(
                            project.customer ||
                            "Not defined"
                        )}
                    </strong>

                </div>


                <div class="insight-card">

                    <span>
                        Problem
                    </span>

                    <strong>
                        ${escapeHTML(
                            project.problem ||
                            "Needs validation"
                        )}
                    </strong>

                </div>


                <div class="insight-card">

                    <span>
                        Stage
                    </span>

                    <strong>
                        ${escapeHTML(
                            project.stage ||
                            "Idea"
                        )}
                    </strong>

                </div>

            </div>


            <!-- BLUEPRINT -->

            <div class="why-fit">

                <strong>
                    Blueprint
                </strong>


                <p>
                    <b>Model:</b>
                    ${escapeHTML(
                        blueprint.model ||
                        "To be defined"
                    )}
                </p>


                <p>
                    <b>Core offer:</b>
                    ${escapeHTML(
                        blueprint.coreOffer ||
                        "To be defined"
                    )}
                </p>


                <p>
                    <b>Revenue:</b>
                    ${escapeHTML(
                        blueprint.revenueModel ||
                        "Not decided"
                    )}
                </p>


                <p>
                    <b>Competition:</b>
                    ${escapeHTML(
                        blueprint.competition ||
                        "Research required"
                    )}
                </p>

            </div>


            <!-- TASKS -->

            ${
                tasks.length
                    ? `

                        <div class="why-fit">

                            <strong>
                                First actions
                            </strong>


                            <ul>

                                ${
                                    tasks
                                        .slice(
                                            0,
                                            6
                                        )
                                        .map(
                                            task => `

                                                <li>

                                                    <b>
                                                        ${escapeHTML(
                                                            task.title ||
                                                            "Task"
                                                        )}
                                                    </b>

                                                    —
                                                    ${escapeHTML(
                                                        task.description ||
                                                        ""
                                                    )}

                                                </li>

                                            `
                                        )
                                        .join("")
                                }

                            </ul>

                        </div>

                    `
                    : ""
            }


            <!-- TOOLS -->

            ${
                tools.length
                    ? `

                        <div class="why-fit">

                            <strong>
                                Key tools
                            </strong>


                            <ul>

                                ${
                                    tools
                                        .slice(
                                            0,
                                            6
                                        )
                                        .map(
                                            tool => `

                                                <li>

                                                    <b>
                                                        ${escapeHTML(
                                                            tool.name ||
                                                            tool.title ||
                                                            "Tool"
                                                        )}
                                                    </b>

                                                    —
                                                    ${escapeHTML(
                                                        tool.whyNeeded ||
                                                        tool.description ||
                                                        ""
                                                    )}

                                                </li>

                                            `
                                        )
                                        .join("")
                                }

                            </ul>

                        </div>

                    `
                    : ""
            }


            <div
                class="card-actions"
            >

                <button
                    class="button primary"
                    data-action="build-business"
                    data-id="${escapeAttribute(
                        key
                    )}"
                >
                    Build This Project →

                </button>


                <button
                    class="button secondary"
                    data-action="save-opportunity"
                    data-id="${escapeAttribute(
                        key
                    )}"
                >
                    Save

                </button>

            </div>

        </div>

    `;


    document.body.appendChild(
        modal
    );


    refreshIcons();
}


function closeOpportunityModal() {

    $("#opportunityModal")
        ?.remove();
}


/* =========================================================
   BUILD PROJECT WORKSPACE
========================================================= */

/**
 * Convert the generated project analysis into the
 * persistent workspace used by Business Builder.
 *
 * We deliberately reuse the existing `businesses`,
 * `checklists` and `checklist_items` tables.
 */
async function buildBusiness(
    key
) {

    if (!state.user) {

        openAuth(
            "login"
        );

        return;
    }


    const opportunity =
        getOpportunity(
            key
        );


    if (!opportunity) {

        notify(
            "Project data is unavailable.",
            "error"
        );

        return;
    }


    closeOpportunityModal();


    const analysis =
        opportunity.analysis ||
        state.projectAnalysis;


    if (!analysis) {

        notify(
            "Project blueprint is unavailable.",
            "error"
        );

        return;
    }


    const project =
        analysis.project ||
        opportunity.project ||
        {};


    /*
     * Avoid creating duplicate workspaces
     * for the same analyzed project.
     */
    const existing =
        state.businesses.find(
            business =>
                String(
                    business.source_opportunity_id
                ) ===
                String(key)
        );


    if (existing) {

        state.currentBusinessId =
            existing.id;

        showPage(
            "businesses"
        );

        renderWorkspace(
            existing.id
        );


        notify(
            "Opening your existing workspace.",
            "success"
        );


        return;
    }


    const button =
        document.querySelector(
            `[data-action="build-business"][data-id="${CSS.escape(key)}"]`
        );


    setButtonLoading(
        button,
        true,
        "Building workspace..."
    );


    try {

        /*
         * Store the complete AI-generated project model
         * inside business_data.
         */
        const businessData = {

            version:
                2,

            project:
                project,

            vision:
                analysis.vision ||
                {},

            blueprint:
                analysis.blueprint ||
                {},

            blueprintStages:
                asArray(
                    analysis.blueprintStages
                ),

            tools:
                asArray(
                    analysis.tools
                ),

            resources:
                asArray(
                    analysis.resources
                ),

            milestones:
                asArray(
                    analysis.milestones
                ),

            nextBestAction:
                analysis.nextBestAction ||
                {},

            memory: {

                updates:
                    [],

                completedEvidence:
                    [],

                decisions:
                    [],

                blockers:
                    [],

                skippedTasks:
                    [],

                lastUpdatedAt:
                    new Date()
                        .toISOString()

            },

            notes:
                ""

        };


        /*
         * Create the project.
         */
        const businessInsert =
            await supabaseClient
                .from("businesses")
                .insert({

                    user_id:
                        state.user.id,

                    source_opportunity_id:
                        key,

                    name:
                        project.name ||
                        "My Project",

                    description:
                        project.description ||
                        "",

                    status:
                        "planning",

                    business_data:
                        businessData

                })
                .select()
                .single();


        if (
            businessInsert.error
        ) {

            throw businessInsert.error;
        }


        const business =
            businessInsert.data;


        /*
         * Create the project's checklist.
         */
        const checklistInsert =
            await supabaseClient
                .from("checklists")
                .insert({

                    user_id:
                        state.user.id,

                    business_id:
                        String(
                            business.id
                        ),

                    title:
                        `${business.name} Development Plan`,

                    description:
                        "Adaptive project plan generated specifically for this project."

                })
                .select()
                .single();


        if (
            checklistInsert.error
        ) {

            throw checklistInsert.error;
        }


        const checklist =
            checklistInsert.data;


        /*
         * Convert generated tasks into persistent checklist items.
         */
        const tasks =
            asArray(
                analysis.tasks
            );


        const taskRows =
            tasks.map(
                (
                    task,
                    index
                ) => ({

                    checklist_id:
                        checklist.id,

                    title:
                        task.title ||
                        `Task ${index + 1}`,

                    description:
                        task.description ||
                        "",

                    position:
                        index,

                    completed:
                        false,

                    stage:
                        task.stage ||
                        "Current",

                    priority:
                        task.priority ||
                        "medium",

                    status:
                        "todo",

                    estimated_minutes:
                        Math.max(
                            5,
                            Math.round(
                                asNumber(
                                    task.estimatedMinutes,
                                    30
                                )
                            )
                        ),

                    resources:
                        asArray(
                            task.resources
                        ),

                    notes:
                        "",

                    dependency_item_id:
                        null

                })
            );


        if (
            taskRows.length
        ) {

            const taskInsert =
                await supabaseClient
                    .from(
                        "checklist_items"
                    )
                    .insert(
                        taskRows
                    );


            if (
                taskInsert.error
            ) {

                throw taskInsert.error;
            }
        }


        /*
         * Refresh all persistent data.
         */
        await loadUserData();


        state.currentBusinessId =
            business.id;


        showPage(
            "businesses"
        );


        renderWorkspace(
            business.id
        );


        notify(
            "Your adaptive project workspace is ready.",
            "success"
        );


    } catch (error) {

        console.error(
            "Build project error:",
            error
        );


        notify(
            friendlyError(
                error
            ),
            "error"
        );


    } finally {

        setButtonLoading(
            button,
            false,
            "Build This Project →"
        );
    }
}


/* =========================================================
   END OF CHUNK 2
========================================================= */
/* =========================================================
   WORKSPACE
========================================================= */

function getCurrentBusiness() {

    return state.businesses.find(
        business =>
            String(business.id) ===
            String(state.currentBusinessId)
    );
}


function businessProgress(
    business
) {

    const items =
        asArray(
            business?.checklist?.checklist_items
        );


    if (!items.length) {
        return 0;
    }


    const completed =
        items.filter(
            item =>
                item.completed
        ).length;


    return Math.round(
        completed /
        items.length *
        100
    );
}


function getNextTask(
    business
) {

    return asArray(
        business?.checklist?.checklist_items
    )
        .sort(
            (a, b) =>
                asNumber(a.position) -
                asNumber(b.position)
        )
        .find(
            item =>
                !item.completed &&
                item.status !== "skipped"
        ) || null;
}


/* =========================================================
   BUSINESSES PAGE
========================================================= */

function renderBusinessesPage() {

    const container =
        $("#businessesContent");


    if (!container) {
        return;
    }


    /*
     * If a workspace is already selected,
     * show the workspace instead of the list.
     */
    if (
        state.currentBusinessId &&
        getCurrentBusiness()
    ) {

        renderWorkspace(
            state.currentBusinessId
        );

        return;
    }


    container.innerHTML = `

        <div class="page-header">

            <p class="eyebrow">
                WORKSPACE HUB
            </p>

            <h2>
                My Projects
            </h2>

            <p>
                Every project gets its own workflow,
                memory, tasks and next move.
            </p>

        </div>


        ${
            state.businesses.length

                ? `

                    <div class="business-grid">

                        ${
                            state.businesses
                                .map(
                                    renderBusinessCard
                                )
                                .join("")
                        }

                    </div>

                `

                : `

                    <div
                        class="empty-state panel"
                    >

                        <div class="empty-state-icon">
                            ◈
                        </div>

                        <h3>
                            No projects yet
                        </h3>

                        <p>
                            Start with what you want to build.
                            Business Builder will create the
                            right system around it.
                        </p>


                        <div
                            style="margin-top:20px;"
                        >

                            <button
                                class="button primary"
                                data-action="start-building"
                            >
                                Start Building →

                            </button>

                        </div>

                    </div>

                `
        }

    `;
}


function renderBusinessCard(
    business
) {

    const progress =
        businessProgress(
            business
        );


    const project =
        business.business_data
            ?.project ||
        {};


    return `

        <article
            class="business-card"
        >

            <span class="business-status">

                ${escapeHTML(
                    business.status ||
                    "planning"
                )}

            </span>


            <h3>

                ${escapeHTML(
                    business.name
                )}

            </h3>


            <p>

                ${escapeHTML(
                    business.description ||
                    "Project workspace"
                )}

            </p>


            ${
                project.type

                    ? `

                        <div class="tags">

                            <span>
                                ${escapeHTML(
                                    formatProjectType(
                                        project.type
                                    )
                                )}
                            </span>

                            ${
                                project.stage

                                    ? `

                                        <span>
                                            ${escapeHTML(
                                                project.stage
                                            )}
                                        </span>

                                    `

                                    : ""
                            }

                        </div>

                    `

                    : ""
            }


            <div
                style="margin-top:16px;"
            >

                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        color:var(--muted);
                        font-size:11px;
                        margin-bottom:6px;
                    "
                >

                    <span>
                        Progress
                    </span>

                    <strong
                        style="color:#fff;"
                    >
                        ${progress}%
                    </strong>

                </div>


                <div class="progress-track">

                    <span
                        style="
                            width:${progress}%;
                        "
                    ></span>

                </div>

            </div>


            <div
                class="card-actions"
            >

                <button
                    class="button primary"
                    data-action="open-workspace"
                    data-id="${escapeAttribute(
                        business.id
                    )}"
                >
                    Open Workspace →

                </button>

            </div>

        </article>

    `;
}


/* =========================================================
   WORKSPACE RENDERING
========================================================= */

function renderWorkspace(
    businessId
) {

    state.currentBusinessId =
        businessId;


    const business =
        getCurrentBusiness();


    const container =
        $("#businessesContent");


    if (
        !business ||
        !container
    ) {

        renderBusinessesPage();

        return;
    }


    const data =
        business.business_data ||
        {};


    const project =
        data.project ||
        {};


    const blueprint =
        data.blueprint ||
        {};


    const memory =
        data.memory ||
        {};


    const tasks =
        asArray(
            business
                .checklist
                ?.checklist_items
        )
            .sort(
                (a, b) =>
                    asNumber(a.position) -
                    asNumber(b.position)
            );


    const milestones =
        asArray(
            data.milestones
        );


    const stages =
        asArray(
            data.blueprintStages
        );


    const tools =
        asArray(
            data.tools
        );


    const resources =
        asArray(
            data.resources
        );


    const progress =
        businessProgress(
            business
        );


    const nextTask =
        getNextTask(
            business
        );


    const nextBestAction =
        data.nextBestAction ||
        {};


    container.innerHTML = `

        <!-- =================================================
             WORKSPACE HEADER
        ================================================= -->

        <div
            class="workspace-header"
        >

            <div>

                <button
                    class="button secondary small"
                    data-action="back-businesses"
                >
                    ← My Projects
                </button>


                <p
                    class="eyebrow"
                    style="margin-top:18px;"
                >
                    ADAPTIVE PROJECT WORKSPACE
                </p>


                <h2>
                    ${escapeHTML(
                        business.name
                    )}
                </h2>


                <p>
                    ${escapeHTML(
                        business.description ||
                        ""
                    )}
                </p>


                <div
                    class="workspace-meta-row"
                >

                    ${
                        project.type

                            ? `

                                <span
                                    class="meta-pill"
                                >
                                    ${escapeHTML(
                                        formatProjectType(
                                            project.type
                                        )
                                    )}
                                </span>

                            `

                            : ""
                    }


                    ${
                        project.stage

                            ? `

                                <span
                                    class="meta-pill"
                                >
                                    ${escapeHTML(
                                        project.stage
                                    )}
                                </span>

                            `

                            : ""
                    }


                    ${
                        project.platform

                            ? `

                                <span
                                    class="meta-pill"
                                >
                                    ${escapeHTML(
                                        project.platform
                                    )}
                                </span>

                            `

                            : ""
                    }

                </div>

            </div>


            <div
                class="workspace-progress"
                style="
                    --progress:${progress * 3.6}deg;
                "
            >

                <div
                    class="workspace-progress-content"
                >

                    <strong>
                        ${progress}%
                    </strong>

                    <span>
                        complete
                    </span>

                </div>

            </div>

        </div>


        <!-- =================================================
             OVERVIEW
        ================================================= -->

        <div
            class="workspace-overview"
        >

            <!-- NEXT ACTION -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        ⚡
                    </span>

                    <strong>
                        Next Best Action
                    </strong>

                </div>


                <div class="next-best">

                    <div class="label">
                        HIGHEST LEVERAGE MOVE
                    </div>


                    <h3>
                        ${escapeHTML(
                            nextBestAction.title ||
                            nextTask?.title ||
                            "No next action yet"
                        )}
                    </h3>


                    <p>
                        ${escapeHTML(
                            nextBestAction.why ||
                            nextTask?.description ||
                            "Business Builder will determine the next useful action from the current project state."
                        )}
                    </p>


                    ${
                        nextBestAction.successLooksLike

                            ? `

                                <p>

                                    <strong>
                                        Success looks like:
                                    </strong>

                                    ${escapeHTML(
                                        nextBestAction
                                            .successLooksLike
                                    )}

                                </p>

                            `

                            : ""
                    }

                </div>


                <button
                    class="button secondary full"
                    style="margin-top:12px;"
                    data-action="workspace-problem"
                >
                    Ask AI What To Do Next →

                </button>

            </section>


            <!-- PROJECT MEMORY -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        🧠
                    </span>

                    <strong>
                        Workspace Memory
                    </strong>

                </div>


                <div
                    class="insight-grid"
                >

                    <div class="insight-card">

                        <span>
                            Updates
                        </span>

                        <strong>
                            ${asArray(
                                memory.updates
                            ).length}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Evidence
                        </span>

                        <strong>
                            ${asArray(
                                memory.completedEvidence
                            ).length}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Decisions
                        </span>

                        <strong>
                            ${asArray(
                                memory.decisions
                            ).length}
                        </strong>

                    </div>

                </div>


                <p
                    class="muted"
                    style="
                        margin-top:12px;
                        font-size:11px;
                    "
                >
                    Business Builder keeps useful context
                    so future AI requests know what has
                    already happened.
                </p>

            </section>

        </div>


        <!-- =================================================
             PLAN + STAGES
        ================================================= -->

        <div
            class="workspace-grid"
        >

            <!-- TASKS -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        ✓
                    </span>

                    <strong>
                        Development Plan
                    </strong>

                    <span
                        class="section-count"
                    >
                        ${tasks.length} tasks
                    </span>

                </div>


                ${
                    tasks.length

                        ? `

                            <div class="task-list">

                                ${
                                    tasks
                                        .map(
                                            renderTask
                                        )
                                        .join("")
                                }

                            </div>

                        `

                        : `

                            <div class="empty-state">

                                <div
                                    class="empty-state-icon"
                                >
                                    ✓
                                </div>

                                <h3>
                                    No tasks yet
                                </h3>

                                <p>
                                    Business Builder will
                                    add actions as the project
                                    becomes clearer.
                                </p>

                            </div>

                        `
                }

            </section>


            <!-- STAGES -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        →
                    </span>

                    <strong>
                        Development Path
                    </strong>

                </div>


                ${
                    stages.length

                        ? `

                            <div
                                class="stage-timeline"
                            >

                                ${
                                    stages
                                        .map(
                                            (
                                                stage,
                                                index
                                            ) => `

                                                <div
                                                    class="stage-item"
                                                >

                                                    <small>
                                                        ${
                                                            Number(
                                                                stage.order ??
                                                                index
                                                            ) + 1
                                                        }
                                                    </small>


                                                    <strong>
                                                        ${escapeHTML(
                                                            stage.title ||
                                                            stage.name ||
                                                            "Stage"
                                                        )}
                                                    </strong>


                                                    <span>
                                                        ${escapeHTML(
                                                            stage.purpose ||
                                                            ""
                                                        )}
                                                    </span>

                                                </div>

                                            `
                                        )
                                        .join("")
                                }

                            </div>

                        `

                        : `

                            <p class="muted">
                                No custom stages yet.
                            </p>

                        `
                }

            </section>

        </div>


        <!-- =================================================
             MILESTONES + TOOLS
        ================================================= -->

        <div
            class="workspace-two-column"
        >

            <!-- MILESTONES -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        ◉
                    </span>

                    <strong>
                        Milestones
                    </strong>

                </div>


                ${
                    milestones.length

                        ? `

                            <div
                                class="milestone-list"
                            >

                                ${
                                    milestones
                                        .map(
                                            (
                                                milestone,
                                                index
                                            ) => `

                                                <label
                                                    class="milestone ${
                                                        milestone.completed
                                                            ? "done"
                                                            : ""
                                                    }"
                                                >

                                                    <input
                                                        type="checkbox"
                                                        data-milestone-index="${index}"
                                                        ${
                                                            milestone.completed
                                                                ? "checked"
                                                                : ""
                                                        }
                                                    >


                                                    <span>
                                                        ${escapeHTML(
                                                            milestone.title ||
                                                            milestone.name ||
                                                            ""
                                                        )}
                                                    </span>

                                                </label>

                                            `
                                        )
                                        .join("")
                                }

                            </div>

                        `

                        : `

                            <p class="muted">
                                No milestones generated yet.
                            </p>

                        `
                }

            </section>


            <!-- TOOLS -->

            <section class="panel">

                <div class="section-title">

                    <span>
                        🛠
                    </span>

                    <strong>
                        Project Tools
                    </strong>

                </div>


                ${
                    tools.length

                        ? `

                            <div
                                class="tool-preview-grid"
                            >

                                ${
                                    tools
                                        .map(
                                            tool => `

                                                <div
                                                    class="tool-preview"
                                                >

                                                    <strong>
                                                        ${escapeHTML(
                                                            tool.name ||
                                                            tool.title ||
                                                            "Tool"
                                                        )}
                                                    </strong>


                                                    <span>
                                                        ${escapeHTML(
                                                            tool.description ||
                                                            tool.whyNeeded ||
                                                            ""
                                                        )}
                                                    </span>


                                                    ${
                                                        tool.cost

                                                            ? `

                                                                <small>
                                                                    ${escapeHTML(
                                                                        tool.cost
                                                                    )}
                                                                </small>

                                                            `

                                                            : ""
                                                    }


                                                    ${
                                                        tool.taskTitle

                                                            ? `

                                                                <small>
                                                                    For:
                                                                    ${escapeHTML(
                                                                        tool.taskTitle
                                                                    )}
                                                                </small>

                                                            `

                                                            : ""
                                                    }

                                                </div>

                                            `
                                        )
                                        .join("")
                                }

                            </div>

                        `

                        : `

                            <p class="muted">
                                No tools generated yet.
                            </p>

                        `
                }

            </section>

        </div>


        <!-- =================================================
             RESOURCES + BLUEPRINT
        ================================================= -->

        <div
            class="workspace-two-column"
        >

            <section class="panel">

                <div class="section-title">

                    <span>
                        ↗
                    </span>

                    <strong>
                        Resources
                    </strong>

                </div>


                ${
                    resources.length

                        ? `

                            <div
                                class="resource-list"
                            >

                                ${
                                    resources
                                        .map(
                                            renderResource
                                        )
                                        .join("")
                                }

                            </div>

                        `

                        : `

                            <p class="muted">
                                No external resources generated yet.
                            </p>

                        `
                }

            </section>


            <section class="panel">

                <div class="section-title">

                    <span>
                        ✦
                    </span>

                    <strong>
                        Blueprint
                    </strong>

                </div>


                <div
                    class="insight-grid"
                >

                    <div class="insight-card">

                        <span>
                            Model
                        </span>

                        <strong>
                            ${escapeHTML(
                                blueprint.model ||
                                "To be defined"
                            )}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Core offer
                        </span>

                        <strong>
                            ${escapeHTML(
                                blueprint.coreOffer ||
                                "To be defined"
                            )}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Revenue
                        </span>

                        <strong>
                            ${escapeHTML(
                                blueprint.revenueModel ||
                                "Not decided"
                            )}
                        </strong>

                    </div>


                    <div class="insight-card">

                        <span>
                            Competition
                        </span>

                        <strong>
                            ${escapeHTML(
                                blueprint.competition ||
                                "Research required"
                            )}
                        </strong>

                    </div>

                </div>

            </section>

        </div>


        <!-- =================================================
             NOTES
        ================================================= -->

        <section class="panel">

            <div class="section-title">

                <span>
                    ✎
                </span>

                <strong>
                    Notes
                </strong>

            </div>


            <textarea
                id="workspaceNotes"
                class="note-area"
                placeholder="Research, pricing ideas, customer observations, experiments..."
            >${escapeHTML(
                data.notes ||
                ""
            )}</textarea>


            <button
                class="button primary"
                style="margin-top:10px;"
                data-action="save-notes"
            >
                Save Notes
            </button>

        </section>


        <!-- =================================================
             ADAPTIVE AI
        ================================================= -->

        <section
            class="panel problem-box"
        >

            <div class="section-title">

                <span>
                    ↻
                </span>

                <strong>
                    Keep the Project Updated
                </strong>

            </div>


            <p class="muted">

                Tell Business Builder what actually happened.
                The AI can compare the new evidence with the
                existing project instead of starting over.

            </p>


            <div
                class="field"
                style="margin-top:14px;"
            >

                <textarea
                    id="problemInput"
                    rows="4"
                    placeholder="Example: I contacted 10 customers and 2 replied. Three said they would use it if matching took less than 5 minutes."
                ></textarea>

            </div>


            <div
                class="card-actions"
            >

                <button
                    id="problemButton"
                    class="button primary"
                    data-action="solve-problem"
                >
                    Analyze Update →

                </button>


                <button
                    class="button secondary"
                    data-action="ask-adaptation"
                >
                    Adapt My Plan

                </button>

            </div>


            <div
                id="problemResponse"
            ></div>

        </section>

    `;


    /*
     * Milestone listeners.
     */
    $$(
        "[data-milestone-index]",
        container
    ).forEach(
        input => {

            input.addEventListener(
                "change",
                () => {

                    toggleMilestone(
                        Number(
                            input.dataset
                                .milestoneIndex
                        ),
                        input.checked
                    );

                }
            );
        }
    );


    refreshIcons();
}


/* =========================================================
   TASK UI
========================================================= */

function renderTask(
    task
) {

    return `

        <label
            class="task ${
                task.completed
                    ? "done"
                    : ""
            } ${
                task.status === "skipped"
                    ? "skipped"
                    : ""
            }"
        >

            <input
                type="checkbox"
                data-task-id="${escapeAttribute(
                    task.id
                )}"
                ${
                    task.completed
                        ? "checked"
                        : ""
                }
            >


            <div
                class="task-content"
            >

                <strong>
                    ${escapeHTML(
                        task.title
                    )}
                </strong>


                <span>
                    ${escapeHTML(
                        task.description ||
                        ""
                    )}
                </span>


                <div
                    class="task-meta"
                >

                    ${
                        task.stage

                            ? `

                                <span>
                                    ${escapeHTML(
                                        task.stage
                                    )}
                                </span>

                            `

                            : ""
                    }


                    ${
                        task.priority

                            ? `

                                <span>
                                    ${escapeHTML(
                                        task.priority
                                    )}
                                </span>

                            `

                            : ""
                    }


                    ${
                        task.estimated_minutes

                            ? `

                                <span>
                                    ${asNumber(
                                        task.estimated_minutes
                                    )}
                                    min
                                </span>

                            `

                            : ""
                    }

                </div>

            </div>

        </label>

    `;
}


function renderResource(
    resource
) {

    const url =
        asText(
            resource?.url
        );


    const content = `

        <strong>
            ${escapeHTML(
                resource?.title ||
                "Resource"
            )}
        </strong>


        <span>
            ${escapeHTML(
                resource?.description ||
                ""
            )}
        </span>

    `;


    if (
        /^https?:\/\//i.test(
            url
        )
    ) {

        return `

            <a
                class="resource"
                href="${escapeAttribute(
                    url
                )}"
                target="_blank"
                rel="noopener noreferrer"
            >
                ${content}
            </a>

        `;
    }


    return `

        <div class="resource">
            ${content}
        </div>

    `;
}


/* =========================================================
   TASK UPDATES
========================================================= */

async function toggleTask(
    taskId,
    completed
) {

    const business =
        getCurrentBusiness();


    if (!business)
        return;


    const timestamp =
        new Date()
            .toISOString();


    const {
        error
    } =
        await supabaseClient
            .from(
                "checklist_items"
            )
            .update({

                completed,

                status:
                    completed
                        ? "completed"
                        : "todo",

                completed_at:
                    completed
                        ? timestamp
                        : null,

                updated_at:
                    timestamp

            })
            .eq(
                "id",
                taskId
            );


    if (error) {

        console.error(
            "Task update error:",
            error
        );


        notify(
            "Could not update this task.",
            "error"
        );


        return;
    }


    /*
     * Keep the business status meaningful.
     */
    await updateBusinessStatus(
        business
    );


    /*
     * Reload to keep the workspace authoritative.
     */
    await loadUserData();

    renderWorkspace(
        business.id
    );
}


async function updateBusinessStatus(
    business
) {

    const progress =
        businessProgress(
            business
        );


    let status =
        "planning";


    if (
        progress >= 100
    ) {

        status =
            "launched";

    } else if (
        progress > 0
    ) {

        status =
            "building";
    }


    await supabaseClient
        .from(
            "businesses"
        )
        .update({

            status,

            updated_at:
                new Date()
                    .toISOString()

        })
        .eq(
            "id",
            business.id
        );
}


/* =========================================================
   NOTES
========================================================= */

async function saveNotes() {

    const business =
        getCurrentBusiness();


    if (!business)
        return;


    const data = {

        ...(business.business_data ||
            {}),

        notes:
            $("#workspaceNotes")
                ?.value ||
            ""

    };


    const {
        error
    } =
        await supabaseClient
            .from(
                "businesses"
            )
            .update({

                business_data:
                    data,

                updated_at:
                    new Date()
                        .toISOString()

            })
            .eq(
                "id",
                business.id
            );


    if (error) {

        console.error(
            "Save notes error:",
            error
        );


        notify(
            "Could not save notes.",
            "error"
        );


        return;
    }


    business.business_data =
        data;


    notify(
        "Notes saved.",
        "success"
    );
}


/* =========================================================
   MILESTONES
========================================================= */

async function toggleMilestone(
    index,
    completed
) {

    const business =
        getCurrentBusiness();


    if (!business)
        return;


    const data = {

        ...(business.business_data ||
            {})

    };


    const milestones =
        asArray(
            data.milestones
        )
            .map(
                (milestone, i) =>
                    i === index
                        ? {
                            ...milestone,
                            completed
                        }
                        : {
                            ...milestone
                        }
            );


    data.milestones =
        milestones;


    const {
        error
    } =
        await supabaseClient
            .from(
                "businesses"
            )
            .update({

                business_data:
                    data,

                updated_at:
                    new Date()
                        .toISOString()

            })
            .eq(
                "id",
                business.id
            );


    if (error) {

        console.error(
            "Milestone update error:",
            error
        );


        notify(
            "Could not update milestone.",
            "error"
        );


        return;
    }


    business.business_data =
        data;


    renderWorkspace(
        business.id
    );
}


/* =========================================================
   PROJECT MEMORY
========================================================= */

/**
 * Store a durable project-memory entry.
 *
 * This is kept inside business_data so the AI can
 * receive it with the rest of the project's context.
 */
function addProjectMemory(
    business,
    memoryEntry
) {

    const data = {

        ...(business.business_data ||
            {})

    };


    data.memory = {

        ...(data.memory ||
            {})

    };


    data.memory.updates = [

        ...asArray(
            data.memory.updates
        ),

        memoryEntry

    ].slice(
        -50
    );


    data.memory.lastUpdatedAt =
        new Date()
            .toISOString();


    return data;
}


/* =========================================================
   ADAPTIVE PROJECT UPDATE
========================================================= */

/**
 * Send new real-world evidence to the AI.
 */
async function adaptProject() {

    const business =
        getCurrentBusiness();


    if (
        !business ||
        state.adaptationBusy
    ) {

        return;
    }


    const input =
        $("#problemInput");


    const updateText =
        asText(
            input?.value
        );


    if (!updateText) {

        notify(
            "Describe what happened first.",
            "warning"
        );


        input?.focus();


        return;
    }


    state.adaptationBusy =
        true;


    const button =
        $(
            '[data-action="ask-adaptation"]'
        );


    setButtonLoading(
        button,
        true,
        "Analyzing..."
    );


    $("#problemResponse")
        .innerHTML = `

            <div
                class="problem-response"
            >
                Comparing your new evidence
                with the current project...
            </div>

        `;


    try {

        const result =
            await aiRequest(
                "adapt_project",
                {

                    profile:
                        getDiscoverProfile(),

                    business:
                        serializeBusinessForAI(
                            business
                        ),

                    updateText

                }
            );


        if (
            result?.insufficientCredits
        ) {

            return;
        }


        renderAdaptationPreview(
            result.adaptation
        );


    } catch (error) {

        console.error(
            "Adaptation error:",
            error
        );


        $("#problemResponse")
            .innerHTML = `

                <div
                    class="problem-response"
                >
                    ${escapeHTML(
                        friendlyError(
                            error
                        )
                    )}
                </div>

            `;


    } finally {

        state.adaptationBusy =
            false;


        setButtonLoading(
            button,
            false,
            "Adapt My Plan"
        );
    }
}


/**
 * Show proposed changes before applying them.
 */
function renderAdaptationPreview(
    adaptation
) {

    if (!adaptation) {

        notify(
            "The AI did not return an adaptation.",
            "error"
        );

        return;
    }


    const changes =
        adaptation.stateChanges ||
        {};


    $("#problemResponse")
        .innerHTML = `

            <div
                class="problem-response"
            >

                <strong>
                    ${escapeHTML(
                        adaptation.summary ||
                        "Business Builder found new information that may change the plan."
                    )}
                </strong>


                <p
                    style="margin-top:8px;"
                >

                    <strong>
                        Detected signal:
                    </strong>

                    ${escapeHTML(
                        adaptation.detectedSignal ||
                        "New evidence"
                    )}

                </p>


                ${
                    adaptation.stageChange

                        ? `

                            <p>
                                <strong>
                                    Stage:
                                </strong>

                                ${escapeHTML(
                                    adaptation.stageChange
                                )}
                            </p>

                        `

                        : ""
                }


                ${
                    changes.validation

                        ? `

                            <p>
                                <strong>
                                    Validation:
                                </strong>

                                ${escapeHTML(
                                    changes.validation
                                )}
                            </p>

                        `

                        : ""
                }


                ${
                    changes.blocker

                        ? `

                            <p>
                                <strong>
                                    Blocker:
                                </strong>

                                ${escapeHTML(
                                    changes.blocker
                                )}
                            </p>

                        `

                        : ""
                }


                <div
                    class="update-box"
                >

                    <h4>
                        Proposed changes
                    </h4>


                    <p>

                        ${
                            asArray(
                                adaptation
                                    .tasksToAdd
                            ).length
                        }

                        tasks to add ·

                        ${
                            asArray(
                                adaptation
                                    .tasksToComplete
                            ).length
                        }

                        to complete ·

                        ${
                            asArray(
                                adaptation
                                    .tasksToSkip
                            ).length
                        }

                        to skip

                    </p>


                    <button
                        class="button primary small"
                        data-action="apply-adaptation"
                        data-adaptation="${escapeAttribute(
                            JSON.stringify(
                                adaptation
                            )
                        )}"
                    >
                        Apply Changes
                    </button>

                </div>

            </div>

        `;
}


/**
 * Apply an AI-generated project update.
 */
async function applyAdaptation(
    adaptation
) {

    const business =
        getCurrentBusiness();


    if (
        !business ||
        !adaptation
    ) {

        return;
    }


    try {

        let data =
            addProjectMemory(
                business,
                {

                    text:
                        asText(
                            $("#problemInput")
                                ?.value
                        ),

                    summary:
                        adaptation.summary ||
                        "",

                    detectedSignal:
                        adaptation.detectedSignal ||
                        "",

                    at:
                        new Date()
                            .toISOString()

                }
            );


        data.project = {

            ...(data.project ||
                {})

        };


        /*
         * Move the project to a new stage
         * when the AI recommends it.
         */
        if (
            adaptation.stageChange
        ) {

            data.project.stage =
                adaptation.stageChange;
        }


        /*
         * Save validation state / blocker information.
         */
        const stateChanges =
            adaptation.stateChanges ||
            {};


        if (
            stateChanges.validation
        ) {

            data.validation =
                stateChanges.validation;
        }


        if (
            stateChanges.blocker
        ) {

            data.blocker =
                stateChanges.blocker;
        }


        /*
         * Update the next best action.
         */
        if (
            adaptation.nextBestAction
        ) {

            data.nextBestAction =
                adaptation.nextBestAction;
        }


        /*
         * Save decisions when the AI supplies them.
         */
        if (
            stateChanges.decision
        ) {

            data.memory.decisions = [

                ...asArray(
                    data.memory.decisions
                ),

                stateChanges.decision

            ].slice(
                -50
            );
        }


        /*
         * Complete tasks requested by the AI.
         */
        const tasks =
            asArray(
                business
                    .checklist
                    ?.checklist_items
            );


        const tasksToComplete =
            new Set(
                asArray(
                    adaptation
                        .tasksToComplete
                )
            );


        const tasksToSkip =
            new Set(
                asArray(
                    adaptation
                        .tasksToSkip
                )
            );


        const updates = [];


        for (
            const task of tasks
        ) {

            if (
                tasksToComplete.has(
                    task.id
                ) ||
                tasksToComplete.has(
                    task.title
                )
            ) {

                updates.push(

                    supabaseClient
                        .from(
                            "checklist_items"
                        )
                        .update({

                            completed:
                                true,

                            status:
                                "completed",

                            completed_at:
                                new Date()
                                    .toISOString(),

                            updated_at:
                                new Date()
                                    .toISOString()

                        })
                        .eq(
                            "id",
                            task.id
                        )

                );

            } else if (
                tasksToSkip.has(
                    task.id
                ) ||
                tasksToSkip.has(
                    task.title
                )
            ) {

                updates.push(

                    supabaseClient
                        .from(
                            "checklist_items"
                        )
                        .update({

                            completed:
                                false,

                            status:
                                "skipped",

                            updated_at:
                                new Date()
                                    .toISOString()

                        })
                        .eq(
                            "id",
                            task.id
                        )

                );
            }
        }


        const updateResults =
            await Promise.all(
                updates
            );


        const failedTaskUpdate =
            updateResults.find(
                result =>
                    result?.error
            );


        if (
            failedTaskUpdate?.error
        ) {

            throw failedTaskUpdate.error;
        }


        /*
         * Add AI-generated tasks.
         */
        const startPosition =
            tasks.length;


        const newTasks =
            asArray(
                adaptation.tasksToAdd
            )
                .map(
                    (
                        task,
                        index
                    ) => ({

                        checklist_id:
                            business
                                .checklist
                                ?.id,

                        title:
                            asText(
                                task.title,
                                "New Task"
                            ),

                        description:
                            asText(
                                task.description
                            ),

                        position:
                            startPosition +
                            index,

                        completed:
                            false,

                        stage:
                            asText(
                                task.stage,
                                adaptation
                                    .stageChange ||
                                "Current"
                            ),

                        priority:
                            asText(
                                task.priority,
                                "medium"
                            ),

                        status:
                            "todo",

                        estimated_minutes:
                            Math.max(
                                5,
                                Math.round(
                                    asNumber(
                                        task
                                            .estimatedMinutes,
                                        30
                                    )
                                )
                            ),

                        resources:
                            asArray(
                                task.resources
                            ),

                        notes:
                            ""

                    })
                )
                .filter(
                    task =>
                        task.checklist_id &&
                        task.title
                );


        if (
            newTasks.length
        ) {

            const {
                error
            } =
                await supabaseClient
                    .from(
                        "checklist_items"
                    )
                    .insert(
                        newTasks
                    );


            if (error) {
                throw error;
            }
        }


        /*
         * Persist the updated project state.
         */
        const {
            error:
                businessError
        } =
            await supabaseClient
                .from(
                    "businesses"
                )
                .update({

                    business_data:
                        data,

                    updated_at:
                        new Date()
                            .toISOString()

                })
                .eq(
                    "id",
                    business.id
                );


        if (businessError) {
            throw businessError;
        }


        await loadUserData();


        renderWorkspace(
            business.id
        );


        notify(
            "Project plan updated.",
            "success"
        );


    } catch (error) {

        console.error(
            "Apply adaptation error:",
            error
        );


        notify(
            "Could not apply the project changes.",
            "error"
        );
    }
}


/* =========================================================
   PROBLEM SOLVER
========================================================= */

async function solveWorkspaceProblem() {

    const business =
        getCurrentBusiness();


    if (
        !business ||
        state.problemBusy
    ) {

        return;
    }


    const input =
        $("#problemInput");


    const question =
        asText(
            input?.value
        );


    if (!question) {

        notify(
            "Describe the problem or update first.",
            "warning"
        );


        input?.focus();


        return;
    }


    state.problemBusy =
        true;


    const button =
        $("#problemButton");


    const response =
        $("#problemResponse");


    setButtonLoading(
        button,
        true,
        "Thinking..."
    );


    response.innerHTML = `

        <div
            class="problem-response"
        >
            Thinking through the current project...
        </div>

    `;


    try {

        const result =
            await aiRequest(
                "problem_solver",
                {

                    profile:
                        getDiscoverProfile(),

                    business:
                        serializeBusinessForAI(
                            business
                        ),

                    question

                }
            );


        if (
            result?.insufficientCredits
        ) {

            return;
        }


        response.innerHTML = `

            <div
                class="problem-response"
            >

                ${escapeHTML(
                    result.answer ||
                    "No answer was returned."
                )}


                ${
                    result.taskUpdate
                        ?.shouldAdd

                        ? `

                            <div
                                class="update-box"
                            >

                                <h4>
                                    Suggested task
                                </h4>


                                <p>
                                    ${escapeHTML(
                                        result
                                            .taskUpdate
                                            .title
                                    )}
                                </p>


                                <button
                                    class="button secondary small"
                                    data-action="add-ai-task"
                                    data-title="${escapeAttribute(
                                        result
                                            .taskUpdate
                                            .title
                                    )}"
                                    data-description="${escapeAttribute(
                                        result
                                            .taskUpdate
                                            .description
                                    )}"
                                    data-priority="${escapeAttribute(
                                        result
                                            .taskUpdate
                                            .priority
                                    )}"
                                >
                                    Add Task
                                </button>

                            </div>

                        `

                        : ""
                }

            </div>

        `;


    } catch (error) {

        console.error(
            "Problem solver error:",
            error
        );


        response.innerHTML = `

            <div
                class="problem-response"
            >
                ${escapeHTML(
                    friendlyError(
                        error
                    )
                )}
            </div>

        `;

    } finally {

        state.problemBusy =
            false;


        setButtonLoading(
            button,
            false,
            "Analyze Update →"
        );
    }
}


/* =========================================================
   ADD AI TASK
========================================================= */

async function addAITask(
    title,
    description,
    priority
) {

    const business =
        getCurrentBusiness();


    if (
        !business?.checklist
    ) {

        return;
    }


    const tasks =
        asArray(
            business
                .checklist
                .checklist_items
        );


    const duplicate =
        tasks.some(
            task =>
                String(
                    task.title
                )
                    .trim()
                    .toLowerCase() ===
                String(
                    title
                )
                    .trim()
                    .toLowerCase()
        );


    if (duplicate) {

        notify(
            "That task already exists.",
            "warning"
        );


        return;
    }


    const {
        error
    } =
        await supabaseClient
            .from(
                "checklist_items"
            )
            .insert({

                checklist_id:
                    business
                        .checklist
                        .id,

                title:
                    title,

                description:
                    description ||

                    "",

                position:
                    tasks.length,

                completed:
                    false,

                stage:
                    "Current",

                priority:
                    priority ||
                    "medium",

                status:
                    "todo",

                estimated_minutes:
                    30,

                resources:
                    [],

                notes:
                    ""

            });


    if (error) {

        console.error(
            "AI task error:",
            error
        );


        notify(
            "Could not add the task.",
            "error"
        );


        return;
    }


    await loadUserData();


    renderWorkspace(
        business.id
    );


    notify(
        "Task added to your workspace.",
        "success"
    );
}


/* =========================================================
   AI CO-FOUNDER
========================================================= */

async function askAssistant(
    question
) {

    if (
        !state.user ||
        state.assistantBusy ||
        !question
    ) {

        return;
    }


    const messages =
        $("#assistantMessages");


    if (!messages)
        return;


    addChatMessage(
        "user",
        question
    );


    state.assistantBusy =
        true;


    const button =
        $("#assistantButton");


    setButtonLoading(
        button,
        true,
        "Thinking..."
    );


    const loadingMessage =
        document.createElement(
            "div"
        );


    loadingMessage.className =
        "chat-message ai";


    loadingMessage.innerHTML = `

        <div class="message-label">
            Business Builder AI
        </div>

        <p>
            Thinking about your current project...
        </p>

    `;


    messages.appendChild(
        loadingMessage
    );


    messages.scrollTop =
        messages.scrollHeight;


    try {

        const business =
            getCurrentBusiness();


        const result =
            await aiRequest(
                "assistant",
                {

                    profile:
                        getDiscoverProfile(),

                    business:
                        business
                            ? serializeBusinessForAI(
                                business
                            )
                            : null,

                    question

                }
            );


        if (
            result?.insufficientCredits
        ) {

            loadingMessage.remove();

            return;
        }


        loadingMessage.remove();


        addChatMessage(
            "ai",
            result.answer ||
            ""
        );


        if (
            result.taskUpdate
                ?.shouldAdd
        ) {

            addChatMessage(
                "ai",
                `Suggested task: ${result.taskUpdate.title}`
            );
        }


    } catch (error) {

        loadingMessage.remove();


        addChatMessage(
            "ai",
            friendlyError(
                error
            )
        );


    } finally {

        state.assistantBusy =
            false;


        setButtonLoading(
            button,
            false,
            "Send"
        );


        messages.scrollTop =
            messages.scrollHeight;
    }
}


function addChatMessage(
    type,
    message
) {

    const container =
        $("#assistantMessages");


    if (!container)
        return;


    const item =
        document.createElement(
            "div"
        );


    item.className =
        `chat-message ${type}`;


    item.innerHTML = `

        <div class="message-label">

            ${
                type === "user"
                    ? "You"
                    : "Business Builder AI"
            }

        </div>


        <p>
            ${escapeHTML(
                message
            )}
        </p>

    `;


    container.appendChild(
        item
    );


    container.scrollTop =
        container.scrollHeight;
}


function renderAssistantIntro() {

    const messages =
        $("#assistantMessages");


    if (
        !messages ||
        messages.children.length > 1
    ) {

        return;
    }


    const business =
        getCurrentBusiness();


    if (!business)
        return;


    addChatMessage(
        "ai",
        `I'm currently aware of "${business.name}". Ask me about its next step, strategy, customers, development, tools or anything else related to the project.`
    );
}


/* =========================================================
   PROFILE
========================================================= */

function renderProfile() {

    const container =
        $("#profileContent");


    if (!container)
        return;


    if (!state.user) {

        container.innerHTML = `

            <div
                class="empty-state panel"
            >

                <div class="empty-state-icon">
                    ◎
                </div>

                <h3>
                    Log in to see your profile
                </h3>

            </div>

        `;


        return;
    }


    const profile =
        state.profile ||
        {};


    const name =
        state.user
            .user_metadata
            ?.full_name ||
        profile.full_name ||
        "Business Builder User";


    container.innerHTML = `

        <div class="panel">

            <div class="form-grid">

                <div class="field">

                    <label>
                        Name
                    </label>

                    <input
                        id="profileName"
                        value="${escapeAttribute(
                            name
                        )}"
                    >

                </div>


                <div class="field">

                    <label>
                        Email
                    </label>

                    <input
                        value="${escapeAttribute(
                            state.user.email ||
                            ""
                        )}"
                        disabled
                    >

                </div>

            </div>


            <div class="form-grid">

                <div class="field">

                    <label>
                        Starting budget
                    </label>

                    <input
                        id="profileBudget"
                        type="number"
                        min="0"
                        value="${asNumber(
                            profile.starting_budget
                        )}"
                    >

                </div>


                <div class="field">

                    <label>
                        Available hours/day
                    </label>

                    <input
                        id="profileTime"
                        type="number"
                        min=".5"
                        max="24"
                        step=".5"
                        value="${asNumber(
                            profile.available_time_per_day,
                            1
                        )}"
                    >

                </div>

            </div>


            <div class="field">

                <label>
                    Skills
                </label>

                <input
                    id="profileSkills"
                    value="${escapeAttribute(
                        asArray(
                            profile.skills
                        ).join(", ")
                    )}"
                >

            </div>


            <div class="field">

                <label>
                    Interests
                </label>

                <input
                    id="profileInterests"
                    value="${escapeAttribute(
                        asArray(
                            profile.interests
                        ).join(", ")
                    )}"
                >

            </div>


            <div class="form-grid">

                <div class="field">

                    <label>
                        Project setting
                    </label>

                    <select
                        id="profileType"
                    >

                        <option value="online">
                            Mostly online
                        </option>

                        <option value="local">
                            Mostly local
                        </option>

                        <option value="either">
                            Either
                        </option>

                    </select>

                </div>


                <div class="field">

                    <label>
                        Experience
                    </label>

                    <select
                        id="profileExperience"
                    >

                        <option value="beginner">
                            Beginner
                        </option>

                        <option value="some">
                            Some experience
                        </option>

                        <option value="experienced">
                            Experienced
                        </option>

                    </select>

                </div>

            </div>


            <div class="field">

                <label>
                    Main goal
                </label>

                <select
                    id="profileGoal"
                >

                    <option value="side">
                        Side income / project
                    </option>

                    <option value="fulltime">
                        Full-time business
                    </option>

                    <option value="startup">
                        Build a startup
                    </option>

                    <option value="explore">
                        Explore
                    </option>

                    <option value="launch">
                        Launch a project
                    </option>

                </select>

            </div>


            <button
                class="button primary"
                data-action="save-profile"
            >
                Save Profile
            </button>


            <p
                class="muted"
                style="
                    margin-top:18px;
                    font-size:11px;
                "
            >
                ${state.credits}
                AI credits available.
            </p>

        </div>

    `;


    $("#profileType").value =
        profile.preferred_business_type ||
        "either";


    $("#profileExperience").value =
        profile.experience_level ||
        "beginner";


    $("#profileGoal").value =
        profile.goal ||
        "explore";
}


async function saveProfile() {

    const payload = {

        full_name:
            asText(
                $("#profileName")
                    ?.value
            ),

        starting_budget:
            asNumber(
                $("#profileBudget")
                    ?.value
            ),

        available_time_per_day:
            asNumber(
                $("#profileTime")
                    ?.value,
                1
            ),

        skills:
            splitCommaList(
                $("#profileSkills")
                    ?.value
            ),

        interests:
            splitCommaList(
                $("#profileInterests")
                    ?.value
            ),

        preferred_business_type:
            $("#profileType")
                ?.value,

        experience_level:
            $("#profileExperience")
                ?.value,

        goal:
            $("#profileGoal")
                ?.value,

        updated_at:
            new Date()
                .toISOString()

    };


    const {
        error
    } =
        await supabaseClient
            .from(
                "profiles"
            )
            .update(
                payload
            )
            .eq(
                "id",
                state.user.id
            );


    if (error) {

        console.error(
            "Profile save error:",
            error
        );


        notify(
            "Could not save profile.",
            "error"
        );


        return;
    }


    state.profile = {

        ...(state.profile ||
            {}),

        ...payload

    };


    applyProfileToDiscoverForm();


    notify(
        "Profile saved.",
        "success"
    );
}


/* =========================================================
   SETTINGS
========================================================= */

function loadPreferences() {

    const reduceMotion =
        localStorage.getItem(
            "bb_reduce_motion"
        ) === "1";


    if (
        $("#reduceMotion")
    ) {

        $("#reduceMotion")
            .checked =
            reduceMotion;
    }


    document.body
        .classList
        .toggle(
            "reduce-motion",
            reduceMotion
        );
}


function saveMotionPreference() {

    const enabled =
        $("#reduceMotion")
            ?.checked;


    localStorage.setItem(
        "bb_reduce_motion",
        enabled
            ? "1"
            : "0"
    );


    document.body
        .classList
        .toggle(
            "reduce-motion",
            enabled
        );
}


/* =========================================================
   PLAN UI
========================================================= */

function openPlans() {

    notify(
        "Payments are not enabled yet.",
        "info"
    );
}


/* =========================================================
   AI SERIALIZATION
========================================================= */

function serializeBusinessForAI(
    business
) {

    if (!business)
        return null;


    const tasks =
        asArray(
            business
                .checklist
                ?.checklist_items
        )
            .sort(
                (a, b) =>
                    asNumber(a.position) -
                    asNumber(b.position)
            );


    return {

        id:
            business.id,

        name:
            business.name,

        description:
            business.description,

        status:
            business.status,

        project:
            business.business_data
                ?.project ||
            {},

        vision:
            business.business_data
                ?.vision ||
            {},

        blueprint:
            business.business_data
                ?.blueprint ||
            {},

        blueprintStages:
            asArray(
                business.business_data
                    ?.blueprintStages
            ),

        tools:
            asArray(
                business.business_data
                    ?.tools
            ),

        resources:
            asArray(
                business.business_data
                    ?.resources
            ),

        milestones:
            asArray(
                business.business_data
                    ?.milestones
            ),

        nextBestAction:
            business.business_data
                ?.nextBestAction ||
            {},

        memory:
            business.business_data
                ?.memory ||
            {},

        progress:
            businessProgress(
                business
            ),

        tasks:
            tasks.map(
                task => ({

                    id:
                        task.id,

                    title:
                        task.title,

                    description:
                        task.description,

                    stage:
                        task.stage,

                    priority:
                        task.priority,

                    status:
                        task.status,

                    completed:
                        task.completed,

                    estimatedMinutes:
                        task.estimated_minutes

                })
            )

    };
}


/* =========================================================
   GLOBAL ACTION HANDLER
========================================================= */

document.addEventListener(
    "click",
    async event => {

        const actionElement =
            event.target.closest(
                "[data-action]"
            );


        if (!actionElement)
            return;


        const action =
            actionElement.dataset.action;


        try {

            switch (
                action
            ) {

                /* -----------------------------------------
                   AUTH / ACCOUNT
                ----------------------------------------- */

                case "close-auth":

                    closeAuth();

                    break;


                case "switch-auth":

                    state.authMode =
                        state.authMode ===
                        "login"
                            ? "signup"
                            : "login";

                    updateAuthUI();

                    break;


                case "account":

                    if (
                        state.user
                    ) {

                        $("#profileMenu")
                            ?.classList
                            .toggle(
                                "hidden"
                            );

                    } else {

                        openAuth(
                            "login"
                        );
                    }

                    break;


                case "open-profile":

                    $("#profileMenu")
                        ?.classList
                        .add(
                            "hidden"
                        );

                    showPage(
                        "profile"
                    );

                    break;


                case "logout":

                    $("#profileMenu")
                        ?.classList
                        .add(
                            "hidden"
                        );

                    await logout();

                    break;


                case "home-login":

                    if (
                        state.user
                    ) {

                        showPage(
                            "profile"
                        );

                    } else {

                        openAuth(
                            "login"
                        );
                    }

                    break;


                /* -----------------------------------------
                   DISCOVER
                ----------------------------------------- */

                case "start-building":

                    showPage(
                        "discover"
                    );

                    break;


                case "retry-analysis":

                    $("#discoverForm")
                        ?.requestSubmit();

                    break;


                case "explore":

                    exploreOpportunity(
                        actionElement
                            .dataset
                            .id
                    );

                    break;


                case "close-opportunity":

                    closeOpportunityModal();

                    break;


                case "save-opportunity":

                    await saveOpportunity(
                        actionElement
                            .dataset
                            .id
                    );

                    break;


                case "build-business":

                    await buildBusiness(
                        actionElement
                            .dataset
                            .id
                    );

                    break;


                /* -----------------------------------------
                   WORKSPACE
                ----------------------------------------- */

                case "open-workspace":

                    state.currentBusinessId =
                        actionElement
                            .dataset
                            .id;

                    showPage(
                        "businesses"
                    );

                    renderWorkspace(
                        state.currentBusinessId
                    );

                    break;


                case "back-businesses":

                    state.currentBusinessId =
                        null;

                    renderBusinessesPage();

                    break;


                case "save-notes":

                    await saveNotes();

                    break;


                case "solve-problem":

                    await solveWorkspaceProblem();

                    break;


                case "ask-adaptation":

                    await adaptProject();

                    break;


                case "apply-adaptation":

                    await applyAdaptation(
                        JSON.parse(
                            actionElement
                                .dataset
                                .adaptation
                        )
                    );

                    break;


                case "add-ai-task":

                    await addAITask(

                        actionElement
                            .dataset
                            .title,

                        actionElement
                            .dataset
                            .description,

                        actionElement
                            .dataset
                            .priority

                    );

                    break;


                /* -----------------------------------------
                   ASSISTANT
                ----------------------------------------- */

                case "assistant-question":

                    showPage(
                        "assistant"
                    );


                    if (
                        $("#assistantInput")
                    ) {

                        $("#assistantInput")
                            .value =
                            actionElement
                                .dataset
                                .question;

                    }


                    $("#assistantForm")
                        ?.requestSubmit();

                    break;


                /* -----------------------------------------
                   PROFILE / PLANS
                ----------------------------------------- */

                case "save-profile":

                    await saveProfile();

                    break;


                case "open-plans":

                    openPlans();

                    break;


                case "close-plans":

                    break;


                case "purchase-plan":

                    openPlans();

                    break;

            }

        } catch (error) {

            console.error(
                "Action error:",
                error
            );


            notify(
                friendlyError(
                    error
                ),
                "error"
            );
        }
    }
);


/* =========================================================
   FORM EVENTS
========================================================= */

$("#authForm")
    ?.addEventListener(
        "submit",
        handleAuth
    );


$("#discoverForm")
    ?.addEventListener(
        "submit",
        analyzeProject
    );


$("#assistantForm")
    ?.addEventListener(
        "submit",
        event => {

            event.preventDefault();


            const input =
                $("#assistantInput");


            const question =
                asText(
                    input?.value
                );


            if (!question)
                return;


            input.value =
                "";


            askAssistant(
                question
            );
        }
    );


$("#reduceMotion")
    ?.addEventListener(
        "change",
        saveMotionPreference
    );


/* =========================================================
   DISCOVER FORM INPUT EVENTS
========================================================= */

[
    "#budget",
    "#time",
    "#skills",
    "#interests",
    "#vision",
    "#additionalInfo",
    "#businessType",
    "#experience",
    "#goal"
]
    .forEach(
        selector => {

            $(selector)
                ?.addEventListener(
                    "input",
                    updateDiscoverProgress
                );


            $(selector)
                ?.addEventListener(
                    "change",
                    updateDiscoverProgress
                );

        }
    );


/* =========================================================
   TASK CHECKBOX EVENTS
========================================================= */

document.addEventListener(
    "change",
    event => {

        const checkbox =
            event.target.closest(
                "[data-task-id]"
            );


        if (!checkbox)
            return;


        toggleTask(
            checkbox.dataset.taskId,
            checkbox.checked
        );
    }
);


/* =========================================================
   PROFILE MENU CLOSE
========================================================= */

document.addEventListener(
    "click",
    event => {

        if (
            !event.target.closest(
                "#profileMenu, #accountButton"
            )
        ) {

            $("#profileMenu")
                ?.classList
                .add(
                    "hidden"
                );
        }
    }
);


/* =========================================================
   NAVIGATION EVENTS
========================================================= */

$$(
    ".nav-item"
).forEach(
    button => {

        button.addEventListener(
            "click",
            () =>
                showPage(
                    button.dataset.page
                )
        );

    }
);


/* =========================================================
   START
========================================================= */

initialize();
