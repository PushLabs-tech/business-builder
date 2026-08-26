"use strict";

/*
============================================================
BUSINESS BUILDER — LEAN FRONTEND
============================================================

Single responsibilities:

1. Supabase auth
2. Profile data
3. Discovery
4. Opportunities
5. Businesses
6. Workspace/tasks
7. AI assistant
8. UI state

Supabase is the source of truth for user data.

localStorage is used ONLY for UI preference:
- reduced motion
============================================================
*/


/* =========================================================
   CONFIG
========================================================= */

const SUPABASE_URL =
    "https://yqhsnktcfnwrjhrokmht.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_tmucuDSmWK0bUWIi9BUggA_5ydIEClk";

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );


/* =========================================================
   STATE
========================================================= */

const state = {
    session: null,
    user: null,
    profile: null,
    credits: null,

    opportunities: [],
    savedOpportunities: [],
    businesses: [],

    currentBusinessId: null,
    authMode: "login",

    analysisBusy: false,
    assistantBusy: false,
    problemBusy: false
};


/* =========================================================
   HELPERS
========================================================= */

const $ = (selector, root = document) =>
    root.querySelector(selector);

const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

function escapeAttribute(value) {
    return escapeHTML(value).replace(/`/g, "&#096;");
}

function text(value, fallback = "") {
    const result = String(value ?? "").trim();
    return result || fallback;
}

function number(value, fallback = 0) {
    const result = Number(value);
    return Number.isFinite(result) ? result : fallback;
}

function array(value) {
    return Array.isArray(value) ? value : [];
}

function splitList(value) {
    return String(value ?? "")
        .split(",")
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, 12);
}

function notify(message, type = "info") {

    const host = $("#toastHost");

    if (!host) return;

    const toast = document.createElement("div");

    toast.className = `toast ${type}`;
    toast.textContent = message;

    host.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3200);
}

function setButtonLoading(button, loading, label) {

    if (!button) return;

    button.disabled = loading;

    if (loading) {
        button.dataset.originalText =
            button.textContent;

        button.innerHTML =
            `<span class="spinner"></span> ${label}`;

    } else {
        button.textContent =
            button.dataset.originalText || label;
    }
}

function formatMoney(value) {

    return new Intl.NumberFormat(
        "en-IN",
        {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }
    ).format(number(value));
}

function uid() {
    return crypto.randomUUID();
}


/* =========================================================
   AUTH
========================================================= */

/* =========================================================
   AUTH
========================================================= */

function openAuth(mode = "login") {
    state.authMode = mode;

    const modal = $("#authModal");
    if (!modal) return;

    modal.classList.remove("hidden");
    updateAuthUI();

    $("#authMessage").textContent = "";

    setTimeout(() => {
        $("#authEmail")?.focus();
    }, 50);
}


function closeAuth() {
    const modal = $("#authModal");

    if (modal) {
        modal.classList.add("hidden");
    }

    const form = $("#authForm");

    if (form) {
        form.reset();
    }

    const message = $("#authMessage");

    if (message) {
        message.textContent = "";
    }
}


function updateAuthUI() {
    const isSignup =
        state.authMode === "signup";

    const title = $("#authTitle");
    const subtitle = $("#authSubtitle");
    const button = $("#authSubmit");
    const switchButton = $("#authSwitch");
    const nameWrap = $("#signupNameWrap");

    if (!title || !subtitle || !button || !switchButton || !nameWrap) {
        return;
    }

    if (isSignup) {

        title.textContent =
            "Create your account";

        subtitle.textContent =
            "Start building your future business.";

        button.textContent =
            "Create Account";

        switchButton.textContent =
            "Already have an account? Log in";

        nameWrap.classList.remove("hidden");

    } else {

        title.textContent =
            "Welcome back";

        subtitle.textContent =
            "Log in to continue building your business.";

        button.textContent =
            "Log In";

        switchButton.textContent =
            "Don't have an account? Sign up";

        nameWrap.classList.add("hidden");
    }
}


async function handleAuth(event) {

    event.preventDefault();

    const email =
        $("#authEmail")?.value.trim();

    const password =
        $("#authPassword")?.value || "";

    const name =
        $("#signupName")?.value.trim() || "";

    const message =
        $("#authMessage");

    const button =
        $("#authSubmit");

    if (!email || !password) {

        if (message) {
            message.textContent =
                "Please enter your email and password.";
        }

        return;
    }

    button.disabled = true;

    message.textContent =
        state.authMode === "signup"
            ? "Creating your account..."
            : "Logging in...";

    try {

        if (state.authMode === "signup") {

            const {
                data,
                error
            } =
                await supabaseClient.auth.signUp({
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

            if (error) {
                throw error;
            }

            if (!data.session) {

                message.textContent =
                    "Account created. Check your email to verify your account.";

                return;
            }

            message.textContent =
                "Account created successfully.";

            closeAuth();

            return;
        }


        /* ==============================
           LOGIN
        ============================== */

        const {
            data,
            error
        } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            throw error;
        }

        if (!data?.session) {

            throw new Error(
                "Login succeeded but no session was returned."
            );
        }

        state.session =
            data.session;

        state.user =
            data.session.user;

        await loadUserData();

        updateAuthUIState();

        closeAuth();

        notify(
            "Welcome back.",
            "success"
        );

        showPage("discover");

    } catch (error) {

        console.error(
            "AUTH ERROR:",
            error
        );

        let errorMessage =
            error?.message ||
            "Login failed.";

        if (
            /invalid login credentials/i.test(
                errorMessage
            )
        ) {
            errorMessage =
                "Incorrect email or password.";
        }

        if (
            /email not confirmed/i.test(
                errorMessage
            )
        ) {
            errorMessage =
                "Your email has not been verified yet.";
        }

        if (
            /user not found/i.test(
                errorMessage
            )
        ) {
            errorMessage =
                "No account exists with that email.";
        }

        message.textContent =
            errorMessage;

    } finally {

        button.disabled = false;

        updateAuthUI();
    }
}


async function logout() {

    const {
        error
    } =
        await supabaseClient.auth.signOut();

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

    state.session = null;
    state.user = null;
    state.profile = null;
    state.credits = null;

    state.businesses = [];
    state.opportunities = [];
    state.savedOpportunities = [];
    state.currentBusinessId = null;

    updateAuthUIState();

    showPage("home");

    notify(
        "Logged out.",
        "success"
    );
}


function friendlyError(error) {

    const message =
        error?.message ||
        "Something went wrong.";

    if (
        /invalid login credentials/i.test(
            message
        )
    ) {
        return "Incorrect email or password.";
    }

    if (
        /email not confirmed/i.test(
            message
        )
    ) {
        return "Please verify your email before logging in.";
    }

    if (
        /insufficient credits/i.test(
            message
        )
    ) {
        return "You don't have enough AI credits.";
    }

    return message;
}

/* =========================================================
   APP INITIALIZATION
========================================================= */

async function initialize() {

    const {
        data,
        error
    } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
    }

    state.session =
        data?.session || null;

    state.user =
        state.session?.user || null;

    updateAuthUIState();

    supabaseClient.auth.onAuthStateChange(
        async (_event, session) => {

            state.session = session;
            state.user = session?.user || null;

            updateAuthUIState();

            if (session) {
                await loadUserData();
            }
        }
    );

    if (state.session) {
        await loadUserData();
    }

    loadPreferences();
    updateDiscoverProgress();
}

function updateAuthUIState() {

    const loggedIn =
        Boolean(state.user);

    $("#accountLabel").textContent =
        loggedIn
            ? "Account"
            : "Log in";

    $("#accountButton")
        .querySelector("span")
        .textContent =
            loggedIn
                ? "👤"
                : "🔐";

    $("#creditPill")
        .classList.toggle(
            "hidden",
            !loggedIn
        );

    const homeButton =
        document.querySelector(
            '[data-action="home-login"]'
        );

    if (homeButton) {

        homeButton.textContent =
            loggedIn
                ? "Open Profile"
                : "Log In";
    }

    if (loggedIn) {

        $("#creditAmount").textContent =
            state.credits ?? "—";
    } else {

        $("#creditAmount").textContent =
            "—";
    }
}

/* =========================================================
   PAGE NAVIGATION
========================================================= */

function showPage(page) {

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
        openAuth("login");

        notify(
            "Log in to access this section.",
            "warning"
        );

        return;
    }

    $$(".page").forEach(section => {
        section.classList.remove("active-page");
    });

    $$(".nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.page === page
        );
    });

    $(`#page-${page}`)
        ?.classList.add("active-page");

    if (page === "businesses") {
        renderBusinessesPage();
    }

    if (page === "profile") {
        renderProfile();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =========================================================
   PROFILE / DATABASE
========================================================= */

async function loadUserData() {

    if (!state.user) return;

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
                    .eq("id", state.user.id)
                    .maybeSingle(),

                supabaseClient
                    .from("businesses")
                    .select("*")
                    .eq("user_id", state.user.id)
                    .order("updated_at", {
                        ascending: false
                    }),

                supabaseClient
                    .from("saved_opportunities")
                    .select("*")
                    .eq("user_id", state.user.id)
                    .order("created_at", {
                        ascending: false
                    })

            ]);

        if (profileResult.error)
            throw profileResult.error;

        if (businessesResult.error)
            throw businessesResult.error;

        if (savedResult.error)
            throw savedResult.error;

        state.profile =
            profileResult.data || null;

        state.businesses =
            await hydrateBusinesses(
                businessesResult.data || []
            );

        state.savedOpportunities =
            savedResult.data || [];

        state.credits =
            state.profile?.credits ?? 0;

        applyProfileToDiscoverForm();
        updateAuthUIState();

        if (
            $(".active-page")?.id === "page-businesses"
        ) {
            renderBusinessesPage();
        }

        if (
            $(".active-page")?.id === "page-profile"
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

async function hydrateBusinesses(businesses) {

    if (!businesses.length)
        return [];

    const ids =
        businesses.map(b => b.id);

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
                ids.map(String)
            )
            .order(
                "position",
                {
                    referencedTable:
                        "checklist_items",
                    ascending: true
                }
            );

    if (error) {
        console.error(
            "Checklist load error:",
            error
        );
    }

    return businesses.map(business => {

        const checklist =
            (checklists || []).find(
                item =>
                    String(item.business_id) ===
                    String(business.id)
            ) || null;

        return {
            ...business,

            checklist
        };
    });
}

async function saveProfileFromDiscover() {

    if (!state.user) return;

    const profileData = getDiscoverProfile();

    const {
        error
    } =
        await supabaseClient
            .from("profiles")
            .update({
                starting_budget:
                    profileData.startingBudget,

                available_time_per_day:
                    profileData.availableTimePerDay,

                skills:
                    profileData.skills,

                interests:
                    profileData.interests,

                preferred_business_type:
                    profileData.preferredBusinessType,

                experience_level:
                    profileData.experienceLevel,

                goal:
                    profileData.goal,

                updated_at:
                    new Date().toISOString()
            })
            .eq(
                "id",
                state.user.id
            );

    if (error)
        throw error;

    state.profile = {
        ...(state.profile || {}),
        ...profileData
    };
}

function getDiscoverProfile() {

    return {

        startingBudget:
            number(
                $("#budget").value
            ),

        availableTimePerDay:
            number(
                $("#time").value,
                1
            ),

        skills:
            splitList(
                $("#skills").value
            ),

        interests:
            splitList(
                $("#interests").value
            ),

        vision:
            text(
                $("#vision").value
            ),

        additionalInfo:
            text(
                $("#additionalInfo").value
            ),

        preferredBusinessType:
            text(
                $("#businessType").value,
                "either"
            ),

        experienceLevel:
            text(
                $("#experience").value,
                "beginner"
            ),

        goal:
            text(
                $("#goal").value,
                "explore"
            )
    };
}

function applyProfileToDiscoverForm() {

    const profile =
        state.profile;

    if (!profile) return;

    $("#budget").value =
        String(
            profile.starting_budget ?? 0
        );

    $("#time").value =
        String(
            profile.available_time_per_day ?? 1
        );

    $("#skills").value =
        array(profile.skills).join(", ");

    $("#interests").value =
        array(profile.interests).join(", ");

    $("#businessType").value =
        profile.preferred_business_type ||
        "online";

    $("#experience").value =
        profile.experience_level ||
        "beginner";

    $("#goal").value =
        profile.goal ||
        "side";

    updateDiscoverProgress();
}

/* =========================================================
   CREDIT PLANS
========================================================= */

const CREDIT_PLANS = [
    {
        id: "free",
        name: "Free",
        price: 0,
        credits: 12,

        description:
            "Start building with the essentials.",

        features: [
            "12 starting AI credits",
            "Opportunity discovery",
            "Basic AI assistant",
            "1 business workspace"
        ]
    },

    {
        id: "pro",
        name: "Pro",
        price: 4.99,
        credits: 150,
        popular: true,

        description:
            "For builders using Business Builder as their everyday AI co-founder.",

        features: [
            "150 AI credits every month",
            "Unlimited business workspaces",
            "Unlimited saved opportunities",
            "Full AI co-founder",
            "Workspace problem solver",
            "AI business roadmaps",
            "Advanced task generation",
            "Priority AI processing",
            "No ads"
        ]
    },

    {
        id: "max",
        name: "Max",
        price: 8.99,
        credits: 500,

        description:
            "For serious builders who want deeper strategy and higher AI usage.",

        features: [
            "500 AI credits every month",
            "Everything in Pro",
            "Advanced business strategy",
            "Deeper launch planning",
            "Higher AI usage limits",
            "Priority processing",
            "Early access to new features",
            "Premium workspace tools"
        ]
    }
];


function openPlans() {

    document
        .getElementById("plansModal")
        ?.remove();

    const modal =
        document.createElement("div");

    modal.id =
        "plansModal";

    modal.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 99999;

        display: flex;
        align-items: center;
        justify-content: center;

        padding: 24px;

        background: rgba(0, 0, 0, .72);
        backdrop-filter: blur(18px);

        overflow-y: auto;
    `;


    modal.innerHTML = `

        <div
            style="
                position:relative;
                width:min(1060px,100%);
                max-height:calc(100vh - 48px);
                overflow:auto;

                background:#10131a;
                border:1px solid #252a35;
                border-radius:24px;

                box-shadow:
                    0 40px 120px rgba(0,0,0,.65);

                padding:32px;
                color:#f4f5f7;
            "
        >

            <button
                type="button"
                data-action="close-plans"

                style="
                    position:absolute;
                    top:18px;
                    right:18px;

                    width:36px;
                    height:36px;

                    border:1px solid #292e39;
                    border-radius:10px;

                    background:#171a22;
                    color:#aeb4c1;

                    font-size:20px;
                    cursor:pointer;
                "
            >
                ×
            </button>


            <div
                style="
                    max-width:650px;
                    margin:0 auto 34px;
                    text-align:center;
                "
            >

                <div
                    style="
                        color:#8f94a1;
                        font-size:11px;
                        font-weight:700;
                        letter-spacing:1.5px;
                        text-transform:uppercase;
                    "
                >
                    BUSINESS BUILDER
                </div>


                <h2
                    style="
                        margin:10px 0 8px;

                        font-size:42px;
                        line-height:1.05;
                        letter-spacing:-1.8px;
                    "
                >
                    Choose the plan
                    that fits how you build.
                </h2>


                <p
                    style="
                        margin:0;
                        color:#8f96a5;
                        font-size:13px;
                        line-height:1.6;
                    "
                >
                    Use AI when you need it.
                    Keep your businesses and progress
                    available on every plan.
                </p>


                <div
                    style="
                        display:inline-flex;
                        align-items:center;
                        gap:8px;

                        margin-top:18px;
                        padding:9px 13px;

                        border:1px solid #292e39;
                        border-radius:999px;

                        background:#151820;

                        color:#aeb4c1;
                        font-size:11px;
                    "
                >
                    <strong
                        style="color:#fff;"
                    >
                        ${Number(state.credits ?? 0)}
                    </strong>

                    credits remaining
                </div>

            </div>


            <div
                style="
                    display:grid;
                    grid-template-columns:
                        repeat(3,minmax(0,1fr));

                    gap:14px;
                "
            >

                ${CREDIT_PLANS.map(
                    plan => `

                    <article
                        style="
                            position:relative;

                            padding:24px;

                            border:
                                1px solid
                                ${
                                    plan.popular
                                        ? "rgba(128,102,255,.55)"
                                        : "#252a35"
                                };

                            border-radius:20px;

                            background:
                                ${
                                    plan.popular
                                        ? "linear-gradient(180deg,#151525,#10131a)"
                                        : "#10131a"
                                };

                            box-shadow:
                                ${
                                    plan.popular
                                        ? "0 20px 70px rgba(128,102,255,.10)"
                                        : "none"
                                };
                        "
                    >

                        ${
                            plan.popular
                                ? `
                                    <div
                                        style="
                                            position:absolute;
                                            top:14px;
                                            right:14px;

                                            padding:5px 8px;

                                            border-radius:999px;

                                            background:rgba(128,102,255,.14);
                                            color:#b8afff;

                                            font-size:9px;
                                            font-weight:800;
                                            letter-spacing:1px;
                                        "
                                    >
                                        MOST POPULAR
                                    </div>
                                `
                                : ""
                        }


                        <div
                            style="
                                color:#9ba1ae;
                                font-size:11px;
                                font-weight:700;
                                letter-spacing:1.2px;
                                text-transform:uppercase;
                            "
                        >
                            ${escapeHTML(plan.name)}
                        </div>


                        <div
                            style="
                                margin-top:13px;
                                font-size:36px;
                                font-weight:800;
                                letter-spacing:-1.5px;
                            "
                        >
                            ${
                                plan.price === 0
                                    ? "$0"
                                    : `$${plan.price.toFixed(2)}`
                            }

                            <span
                                style="
                                    color:#777e8d;
                                    font-size:11px;
                                    font-weight:500;
                                    letter-spacing:0;
                                "
                            >
                                ${
                                    plan.price === 0
                                        ? "forever"
                                        : "/ month"
                                }
                            </span>
                        </div>


                        <div
                            style="
                                margin-top:4px;
                                color:#d7d9df;
                                font-size:13px;
                                font-weight:700;
                            "
                        >
                            ${plan.credits} AI credits
                            ${
                                plan.price > 0
                                    ? " / month"
                                    : ""
                            }
                        </div>


                        <p
                            style="
                                min-height:58px;

                                margin:
                                    12px 0 0;

                                color:#8f96a5;

                                font-size:11px;
                                line-height:1.6;
                            "
                        >
                            ${escapeHTML(
                                plan.description
                            )}
                        </p>


                        <div
                            style="
                                margin-top:20px;
                                padding-top:18px;

                                border-top:
                                    1px solid #252a35;
                            "
                        >

                            ${plan.features.map(
                                feature => `
                                    <div
                                        style="
                                            display:flex;
                                            gap:9px;

                                            margin-bottom:10px;

                                            color:#c8ccd5;

                                            font-size:11px;
                                            line-height:1.4;
                                        "
                                    >
                                        <span
                                            style="
                                                color:#8f94a1;
                                                font-weight:700;
                                            "
                                        >
                                            ✓
                                        </span>

                                        <span>
                                            ${escapeHTML(
                                                feature
                                            )}
                                        </span>
                                    </div>
                                `
                            ).join("")}

                        </div>


                        <button
                            type="button"

                            data-action="purchase-plan"

                            data-plan="${plan.id}"

                            ${
                                plan.id === "free"
                                    ? "disabled"
                                    : ""
                            }

                            style="
                                width:100%;
                                margin-top:18px;

                                padding:12px 14px;

                                border-radius:10px;

                                border:
                                    1px solid
                                    ${
                                        plan.popular
                                            ? "#8066ff"
                                            : "#303642"
                                    };

                                background:
                                    ${
                                        plan.popular
                                            ? "#8066ff"
                                            : "#171a22"
                                    };

                                color:#fff;

                                font-size:11px;
                                font-weight:700;

                                cursor:
                                    ${
                                        plan.id === "free"
                                            ? "default"
                                            : "pointer"
                                    };

                                opacity:
                                    ${
                                        plan.id === "free"
                                            ? ".55"
                                            : "1"
                                    };
                            "
                        >
                            ${
                                plan.id === "free"
                                    ? "Current Plan"
                                    : `Continue with ${escapeHTML(plan.name)}`
                            }
                        </button>

                    </article>

                `
                ).join("")}

            </div>


            <div
                style="
                    margin-top:22px;
                    text-align:center;

                    color:#707785;
                    font-size:10px;
                    line-height:1.6;
                "
            >
                Your businesses, saved opportunities and workspace
                progress remain available even when you have no AI credits.
            </div>

        </div>
    `;


    document.body.appendChild(
        modal
    );
}


function closePlans() {

    document
        .getElementById("plansModal")
        ?.remove();
}
/* =========================================================
   EDGE FUNCTION
========================================================= */


async function aiRequest(action, payload = {}) {

    if (!state.user) {
        throw new Error(
            "You must be logged in."
        );
    }
    const currentCredits =
    Number(state.credits ?? 0);

if (currentCredits <= 0) {

    openPlans();

    throw new Error(
        "You're out of AI credits."
    );
}
    const {
        data: {
            session
        }
    } =
        await supabaseClient.auth.getSession();

    if (!session?.access_token) {

        throw new Error(
            "Your login session has expired. Please log in again."
        );
    }

    const requestId =
        crypto.randomUUID();

    const functionUrl =
        `${SUPABASE_URL}/functions/v1/analyze-business`;

    let response;

    try {

        response =
            await fetch(
                functionUrl,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${session.access_token}`,

                        "apikey":
                            SUPABASE_PUBLISHABLE_KEY
                    },

                    body:
                        JSON.stringify({
                            action,
                            requestId,
                            ...payload
                        })
                }
            );

    } catch (networkError) {

        console.error(
            "Edge Function network error:",
            networkError
        );

        throw new Error(
            "Could not connect to the Business Builder AI server."
        );
    }


    const raw =
        await response.text();

    let data = null;

    try {
        data =
            raw
                ? JSON.parse(raw)
                : null;
    } catch {

        console.error(
            "Non-JSON Edge Function response:",
            raw
        );
    }


    if (!response.ok) {

        console.error(
            "Edge Function HTTP error:",
            response.status,
            data || raw
        );

        const serverMessage =
            data?.error?.message ||
            data?.message ||
            "";

        if (
            response.status === 404
        ) {
            throw new Error(
                "The analyze-business Edge Function was not found. Check that it is deployed with the exact name: analyze-business."
            );
        }

        if (
            response.status === 401
        ) {
            throw new Error(
                "The Edge Function rejected your login session. Please log out and log in again."
            );
        }

        if (
    response.status === 402
) {
    openPlans();

    return {
        ok: false,
        insufficientCredits: true
    };
}{

    openPlans();

    throw new Error(
        serverMessage ||
        "You don't have enough AI credits."
    );
}

        throw new Error(
            serverMessage ||
            `AI server error (${response.status}).`
        );
    }


    if (!data?.ok) {

        throw new Error(
            data?.error?.message ||
            "The AI server returned an invalid response."
        );
    }


    if (
        typeof data.creditsRemaining ===
        "number"
    ) {

        state.credits =
            data.creditsRemaining;

        updateAuthUIState();
    }


    return data;
}

/* =========================================================
   DISCOVER
========================================================= */

async function analyzeOpportunities(event) {

    event.preventDefault();

    if (!state.user) {
        openAuth("login");
        return;
    }

    if (state.analysisBusy)
        return;

    const profile =
        getDiscoverProfile();

    if (!profile.skills.length) {
        notify(
            "Add at least one skill.",
            "warning"
        );
        $("#skills").focus();
        return;
    }

    if (!profile.interests.length) {
        notify(
            "Add at least one interest.",
            "warning"
        );
        $("#interests").focus();
        return;
    }

    state.analysisBusy = true;

    const button =
        $("#analyzeButton");

    setButtonLoading(
        button,
        true,
        "Analyzing..."
    );

    renderAnalysisLoading();

    try {

        await saveProfileFromDiscover();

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

state.opportunities =
    array(result.opportunities);

        renderOpportunities();

        notify(
            `${state.opportunities.length} opportunities found.`,
            "success"
        );

    } catch (error) {

        console.error(
            "Analysis error:",
            error
        );

        renderAnalysisError(
            friendlyError(error)
        );

    } finally {

        state.analysisBusy = false;

        setButtonLoading(
            button,
            false,
            "Analyze My Opportunities →"
        );
    }
}

function renderAnalysisLoading() {

    $("#discoverResults")
        .classList.remove("hidden");

    $("#resultCount")
        .textContent = "Analyzing";

    $("#businessCards").innerHTML = `
        <div class="loading-card">
            <div class="spinner"></div>
            <strong>Analyzing your profile</strong>
            <span>
                Comparing budget, skills, interests, time and goals...
            </span>
        </div>
    `;

    $("#discoverResults")
        .scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
}

function renderAnalysisError(message) {

    $("#discoverResults")
        .classList.remove("hidden");

    $("#resultCount")
        .textContent = "Error";

    $("#businessCards").innerHTML = `
        <div class="loading-card">
            <strong>Analysis unavailable</strong>
            <span>${escapeHTML(message)}</span>
            <div style="margin-top:16px;">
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

function renderOpportunities() {

    const opportunities =
        state.opportunities;

    $("#discoverResults")
        .classList.remove("hidden");

    $("#resultCount")
        .textContent =
            `${opportunities.length} idea${opportunities.length === 1 ? "" : "s"}`;

    if (!opportunities.length) {

        $("#businessCards").innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">⌕</div>
                <h3>No opportunities found</h3>
                <p>
                    Try giving more detail about your skills,
                    interests or goal.
                </p>
            </div>
        `;

        return;
    }

    $("#businessCards").innerHTML =
        opportunities.map(
            (opportunity, index) => `
                <article class="opportunity-card">

                    <div class="card-top">

                        <div>
                            <p class="eyebrow">
                                OPPORTUNITY ${index + 1}
                            </p>
                        </div>

                        <div>
                            <div
                                class="score"
                                title="${escapeAttribute(opportunity.estimatedStartComplexity)}"
                            >
                                <span style="width:${complexityPercent(opportunity.estimatedStartComplexity)}%"></span>
                            </div>
                        </div>

                    </div>

                    <h3>
                        ${escapeHTML(opportunity.title)}
                    </h3>

                    <p>
                        ${escapeHTML(opportunity.summary)}
                    </p>

                    <div class="tags">
                        ${
                            array(opportunity.requiredSkills)
                                .slice(0, 5)
                                .map(skill =>
                                    `<span>${escapeHTML(skill)}</span>`
                                )
                                .join("")
                        }

                        <span>
                            ${escapeHTML(
                                opportunity.estimatedStartComplexity
                            )}
                        </span>
                    </div>

                    <div class="why-fit">

                        <strong>Why it fits</strong>

                        <ul>
                            ${
                                array(opportunity.whyItFits)
                                    .slice(0, 4)
                                    .map(reason =>
                                        `<li>${escapeHTML(reason)}</li>`
                                    )
                                    .join("")
                            }
                        </ul>

                    </div>

                    <div class="card-actions">

                        <button
                            class="button primary"
                            data-action="explore"
                            data-id="${escapeAttribute(opportunity.opportunityKey)}"
                        >
                            Explore →
                        </button>

                        <button
                            class="button secondary"
                            data-action="save-opportunity"
                            data-id="${escapeAttribute(opportunity.opportunityKey)}"
                        >
                            Save
                        </button>

                    </div>

                </article>
            `
        ).join("");
}

function complexityPercent(value) {

    switch (
        String(value).toLowerCase()
    ) {
        case "low":
            return 35;

        case "medium":
            return 65;

        case "high":
            return 90;

        default:
            return 60;
    }
}

function getOpportunity(key) {

    return state.opportunities.find(
        item =>
            item.opportunityKey ===
            key
    );
}


/* =========================================================
   SAVE OPPORTUNITY
========================================================= */

async function saveOpportunity(key) {

    const opportunity =
        getOpportunity(key);

    if (!opportunity) {
        notify(
            "Opportunity no longer exists.",
            "error"
        );
        return;
    }

    try {

        const {
            error
        } =
            await supabaseClient
                .from("saved_opportunities")
                .upsert(
                    {
                        user_id:
                            state.user.id,

                        opportunity_key:
                            opportunity.opportunityKey,

                        title:
                            opportunity.title,

                        summary:
                            opportunity.summary,

                        opportunity_data:
                            opportunity
                    },
                    {
                        onConflict:
                            "user_id,opportunity_key"
                    }
                );

        if (error) throw error;

        state.savedOpportunities =
            [
                {
                    user_id:
                        state.user.id,

                    opportunity_key:
                        opportunity.opportunityKey,

                    title:
                        opportunity.title,

                    summary:
                        opportunity.summary,

                    opportunity_data:
                        opportunity
                },
                ...state.savedOpportunities.filter(
                    item =>
                        item.opportunity_key !==
                        opportunity.opportunityKey
                )
            ];

        notify(
            "Opportunity saved.",
            "success"
        );

    } catch (error) {

        console.error(
            "Save opportunity error:",
            error
        );

        notify(
            "Could not save this opportunity.",
            "error"
        );
    }
}


/* =========================================================
   EXPLORE MODAL
========================================================= */

function exploreOpportunity(key) {

    const opportunity =
        getOpportunity(key);

    if (!opportunity) return;

    const existing =
        $("#opportunityModal");

    if (existing)
        existing.remove();

    const modal =
        document.createElement("div");

    modal.id =
        "opportunityModal";

    modal.className =
        "modal";

    modal.innerHTML = `
        <div class="modal-backdrop" data-action="close-opportunity"></div>

        <div class="auth-card">

            <button
                class="modal-close"
                data-action="close-opportunity"
            >
                ×
            </button>

            <p class="eyebrow">
                OPPORTUNITY
            </p>

            <h2>
                ${escapeHTML(opportunity.title)}
            </h2>

            <p class="muted">
                ${escapeHTML(opportunity.summary)}
            </p>

            <div class="why-fit" style="margin-top:20px;">

                <strong>Why this fits you</strong>

                <ul>
                    ${
                        array(opportunity.whyItFits)
                            .map(item =>
                                `<li>${escapeHTML(item)}</li>`
                            )
                            .join("")
                    }
                </ul>

            </div>

            <div class="why-fit">

                <strong>What you'll need</strong>

                <ul>
                    ${
                        array(opportunity.requiredSkills)
                            .map(item =>
                                `<li>${escapeHTML(item)}</li>`
                            )
                            .join("")
                    }
                </ul>

            </div>

            <div class="why-fit">

                <strong>Suggested first steps</strong>

                <ul>
                    ${
                        array(opportunity.suggestedNextSteps)
                            .map(item =>
                                `<li>${escapeHTML(item)}</li>`
                            )
                            .join("")
                    }
                </ul>

            </div>

            <div class="card-actions">

                <button
                    class="button primary"
                    data-action="build-business"
                    data-id="${escapeAttribute(opportunity.opportunityKey)}"
                >
                    Build This Business →
                </button>

                <button
                    class="button secondary"
                    data-action="save-opportunity"
                    data-id="${escapeAttribute(opportunity.opportunityKey)}"
                >
                    Save
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);
}

function closeOpportunityModal() {

    $("#opportunityModal")?.remove();
}


/* =========================================================
   BUILD BUSINESS
========================================================= */

async function buildBusiness(key) {

    const opportunity =
        getOpportunity(key);

    if (!opportunity) return;

    closeOpportunityModal();

    const existing =
        state.businesses.find(
            business =>
                business.source_opportunity_id ===
                opportunity.opportunityKey
        );

    if (existing) {

        state.currentBusinessId =
            existing.id;

        showPage("businesses");

        renderWorkspace(existing.id);

        notify(
            "Opening your existing workspace.",
            "success"
        );

        return;
    }

    const button =
        $(`[data-action="build-business"][data-id="${CSS.escape(key)}"]`);

    if (button) {
        setButtonLoading(
            button,
            true,
            "Building..."
        );
    }

    try {

        const result =
            await aiRequest(
                "build_plan",
                {
                    profile:
                        getDiscoverProfile(),

                    opportunity
                }
            );

        const {
            business,
            tasks,
            milestones,
            resources
        } =
            result.plan;

        let createdBusiness;

        const insertResult =
            await supabaseClient
                .from("businesses")
                .insert({
                    user_id:
                        state.user.id,

                    source_opportunity_id:
                        opportunity.opportunityKey,

                    name:
                        business.name,

                    description:
                        business.description,

                    status:
                        "planning",

                    business_data: {
                        goal:
                            business.goal,

                        current_stage:
                            business.currentStage,

                        notes:
                            "",

                        milestones:
                            milestones || [],

                        resources:
                            resources || [],

                        opportunity:
                            opportunity
                    }
                })
                .select()
                .single();

        if (insertResult.error) {

            if (
                insertResult.error.code ===
                "23505"
            ) {

                const existingResult =
                    await supabaseClient
                        .from("businesses")
                        .select("*")
                        .eq(
                            "user_id",
                            state.user.id
                        )
                        .eq(
                            "source_opportunity_id",
                            opportunity.opportunityKey
                        )
                        .single();

                if (existingResult.error)
                    throw existingResult.error;

                createdBusiness =
                    existingResult.data;

            } else {

                throw insertResult.error;
            }

        } else {

            createdBusiness =
                insertResult.data;
        }

        const checklistResult =
            await supabaseClient
                .from("checklists")
                .insert({
                    user_id:
                        state.user.id,

                    business_id:
                        String(
                            createdBusiness.id
                        ),

                    title:
                        `${createdBusiness.name} Development Plan`,

                    description:
                        "Action plan for building this business."
                })
                .select()
                .single();

        let checklist =
            checklistResult.data;

        if (
            checklistResult.error &&
            checklistResult.error.code ===
                "23505"
        ) {

            const existingChecklist =
                await supabaseClient
                    .from("checklists")
                    .select("*")
                    .eq(
                        "user_id",
                        state.user.id
                    )
                    .eq(
                        "business_id",
                        String(
                            createdBusiness.id
                        )
                    )
                    .single();

            if (existingChecklist.error)
                throw existingChecklist.error;

            checklist =
                existingChecklist.data;

        } else if (checklistResult.error) {

            throw checklistResult.error;
        }


        if (
            !createdBusiness.checklist
                ?.checklist_items?.length
        ) {

            const itemRows =
                array(tasks).map(
                    (task, index) => ({
                        checklist_id:
                            checklist.id,

                        title:
                            task.title,

                        description:
                            task.description,

                        position:
                            index,

                        completed:
                            false,

                        stage:
                            task.stage,

                        priority:
                            task.priority,

                        status:
                            "todo",

                        estimated_minutes:
                            task.estimatedMinutes,

                        resources:
                            task.resources || [],

                        notes:
                            "",

                        dependency_item_id:
                            null
                    })
                );

            if (itemRows.length) {

                const itemsResult =
                    await supabaseClient
                        .from("checklist_items")
                        .insert(itemRows);

                if (itemsResult.error)
                    throw itemsResult.error;
            }
        }

        await loadUserData();

        const loaded =
            state.businesses.find(
                businessItem =>
                    businessItem.id ===
                    createdBusiness.id
            );

        state.currentBusinessId =
            createdBusiness.id;

        showPage("businesses");

        renderWorkspace(
            loaded?.id ||
            createdBusiness.id
        );

        notify(
            "Your business workspace is ready.",
            "success"
        );

    } catch (error) {

        console.error(
            "Build business error:",
            error
        );

        notify(
            friendlyError(error),
            "error"
        );

    } finally {

        if (button) {
            setButtonLoading(
                button,
                false,
                "Build This Business →"
            );
        }
    }
}


/* =========================================================
   BUSINESS PAGE
========================================================= */

function renderBusinessesPage() {

    if (state.currentBusinessId) {

        const exists =
            state.businesses.find(
                item =>
                    item.id ===
                    state.currentBusinessId
            );

        if (exists) {
            renderWorkspace(
                state.currentBusinessId
            );
            return;
        }
    }

    const container =
        $("#businessesContent");

    if (!container) return;

    container.innerHTML = `
        <div class="page-header">
            <p class="eyebrow">YOUR WORKSPACE</p>
            <h2>My Businesses</h2>
            <p>
                Everything you decide to build lives here.
            </p>
        </div>

        ${
            state.businesses.length
                ? `
                    <div class="business-grid">
                        ${state.businesses.map(
                            business => renderBusinessCard(
                                business
                            )
                        ).join("")}
                    </div>
                `
                : `
                    <div class="empty-state panel">
                        <div class="empty-state-icon">◈</div>
                        <h3>No businesses yet</h3>
                        <p>
                            Find an opportunity and build your first
                            business workspace.
                        </p>

                        <div style="margin-top:20px;">
                            <button
                                class="button primary"
                                data-action="start-building"
                            >
                                Discover Opportunities →
                            </button>
                        </div>
                    </div>
                `
        }
    `;
}

function renderBusinessCard(business) {

    const progress =
        businessProgress(business);

    return `
        <article class="business-card">

            <span class="business-status">
                ${escapeHTML(
                    business.status || "planning"
                )}
            </span>

            <h3>
                ${escapeHTML(business.name)}
            </h3>

            <p>
                ${escapeHTML(
                    business.description ||
                    "Business workspace"
                )}
            </p>

            <div style="margin-top:16px;">
                <div style="
                    display:flex;
                    justify-content:space-between;
                    color:var(--muted);
                    font-size:11px;
                    margin-bottom:6px;
                ">
                    <span>Progress</span>
                    <strong style="color:#fff;">
                        ${progress}%
                    </strong>
                </div>

                <div class="progress-track">
                    <span style="width:${progress}%"></span>
                </div>
            </div>

            <div class="card-actions">

                <button
                    class="button primary"
                    data-action="open-workspace"
                    data-id="${escapeAttribute(business.id)}"
                >
                    Open Workspace →
                </button>

            </div>

        </article>
    `;
}


/* =========================================================
   WORKSPACE
========================================================= */

function businessProgress(business) {

    const items =
        array(
            business.checklist?.checklist_items
        );

    if (!items.length)
        return 0;

    const completed =
        items.filter(
            item => item.completed
        ).length;

    return Math.round(
        completed /
        items.length *
        100
    );
}

function getCurrentBusiness() {

    return state.businesses.find(
        business =>
            String(business.id) ===
            String(state.currentBusinessId)
    );
}

function renderWorkspace(id) {

    state.currentBusinessId =
        id;

    const business =
        getCurrentBusiness();

    if (!business) {
        renderBusinessesPage();
        return;
    }

    const container =
        $("#businessesContent");

    if (!container) return;

    const items =
        array(
            business.checklist?.checklist_items
        ).sort(
            (a,b) =>
                number(a.position) -
                number(b.position)
        );

    const progress =
        businessProgress(
            business
        );

    const incomplete =
        items.filter(
            task =>
                !task.completed
        );

    const nextTask =
        incomplete[0] || null;

    const data =
        business.business_data || {};

    const milestones =
        array(data.milestones);

    const resources =
        array(data.resources);

    container.innerHTML = `
        <div class="workspace-header">

            <div>

                <button
                    class="button secondary small"
                    data-action="back-businesses"
                >
                    ← My Businesses
                </button>

                <p class="eyebrow" style="margin-top:18px;">
                    BUSINESS WORKSPACE
                </p>

                <h2>
                    ${escapeHTML(business.name)}
                </h2>

                <p>
                    ${escapeHTML(
                        business.description || ""
                    )}
                </p>

            </div>

            <div
                class="workspace-progress"
                style="--progress:${progress * 3.6}deg;"
            >
                <div class="workspace-progress-content">
                    <strong>${progress}%</strong>
                    <span>complete</span>
                </div>
            </div>

        </div>


        <div class="workspace-grid">

            <section class="panel">

                <div class="section-title">
                    <span>✓</span>
                    <strong>Development Plan</strong>
                    <span class="section-count">
                        ${items.length} tasks
                    </span>
                </div>

                ${
                    items.length
                        ? `
                            <div class="task-list">
                                ${items.map(
                                    task =>
                                        renderTask(
                                            task
                                        )
                                ).join("")}
                            </div>
                        `
                        : `
                            <div class="empty-state">
                                <div class="empty-state-icon">✓</div>
                                <h3>No tasks yet</h3>
                                <p>
                                    This workspace doesn't have tasks yet.
                                </p>
                            </div>
                        `
                }

            </section>


            <section class="panel">

                <div class="section-title">
                    <span>→</span>
                    <strong>Your Next Move</strong>
                </div>

                ${
                    nextTask
                        ? `
                            <div class="next-action">

                                <div class="next-action-icon">
                                    →
                                </div>

                                <div>

                                    <strong>
                                        ${escapeHTML(
                                            nextTask.title
                                        )}
                                    </strong>

                                    <p>
                                        ${
                                            escapeHTML(
                                                nextTask.description ||
                                                "Complete this task before moving to later stages."
                                            )
                                        }
                                    </p>

                                    ${
                                        nextTask.priority
                                            ? `
                                                <div class="task-meta">
                                                    <span>
                                                        ${escapeHTML(
                                                            nextTask.priority
                                                        )}
                                                    </span>
                                                </div>
                                            `
                                            : ""
                                    }

                                </div>

                            </div>
                        `
                        : `
                            <div class="next-action">
                                <div class="next-action-icon">✓</div>
                                <div>
                                    <strong>Great work.</strong>
                                    <p>
                                        You've completed every current task.
                                        Review the business and decide what
                                        should be improved next.
                                    </p>
                                </div>
                            </div>
                        `
                }


                <div style="margin-top:15px;">
                    <button
                        class="button secondary full"
                        data-action="workspace-problem"
                    >
                        Ask AI What To Do Next →
                    </button>
                </div>

            </section>


            <section class="panel">

                <div class="section-title">
                    <span>✎</span>
                    <strong>Notes</strong>
                </div>

                <textarea
                    id="workspaceNotes"
                    class="note-area"
                    placeholder="Customer research, pricing ideas, experiments, observations..."
                >${escapeHTML(
                    data.notes || ""
                )}</textarea>

                <div style="margin-top:10px;">
                    <button
                        class="button primary"
                        data-action="save-notes"
                    >
                        Save Notes
                    </button>
                </div>

            </section>

        </div>


        <div class="workspace-two-column">

            <section class="panel">

                <div class="section-title">
                    <span>◉</span>
                    <strong>Milestones</strong>
                </div>

                ${
                    milestones.length
                        ? `
                            <div class="milestone-list">
                                ${milestones.map(
                                    (milestone, index) => `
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
                                                    milestone.title || milestone.name || ""
                                                )}
                                            </span>
                                        </label>
                                    `
                                ).join("")}
                            </div>
                        `
                        : `
                            <p class="muted">
                                No milestones have been added yet.
                            </p>
                        `
                }

            </section>


            <section class="panel">

                <div class="section-title">
                    <span>↗</span>
                    <strong>Resources</strong>
                </div>

                ${
                    resources.length
                        ? `
                            <div class="resource-list">
                                ${resources.map(
                                    resource => renderResource(
                                        resource
                                    )
                                ).join("")}
                            </div>
                        `
                        : `
                            <p class="muted">
                                No external resources were generated.
                            </p>
                        `
                }

            </section>

        </div>


        <section class="panel problem-box">

            <div class="section-title">
                <span>✦</span>
                <strong>Workspace AI</strong>
            </div>

            <p class="muted">
                Ask a specific question about this business and
                Business Builder will use your current tasks and stage.
            </p>

            <div class="field" style="margin-top:14px;">
                <textarea
                    id="problemInput"
                    rows="3"
                    placeholder="Example: I can't get people interested in my idea. What should I do?"
                ></textarea>
            </div>

            <button
                id="problemButton"
                class="button primary"
                data-action="solve-problem"
            >
                Solve Problem →
            </button>

            <div id="problemResponse"></div>

        </section>
    `;

    const milestoneInputs =
        $$(
            "[data-milestone-index]",
            container
        );

    milestoneInputs.forEach(
        input => {
            input.addEventListener(
                "change",
                () =>
                    toggleMilestone(
                        Number(
                            input.dataset.milestoneIndex
                        ),
                        input.checked
                    )
            );
        }
    );
}

function renderTask(task) {

    return `
        <label class="task ${
            task.completed
                ? "done"
                : ""
        }">

            <input
                type="checkbox"
                data-task-id="${escapeAttribute(task.id)}"
                ${
                    task.completed
                        ? "checked"
                        : ""
                }
            >

            <div class="task-content">

                <strong>
                    ${escapeHTML(task.title)}
                </strong>

                <span>
                    ${escapeHTML(
                        task.description || ""
                    )}
                </span>

                <div class="task-meta">

                    ${
                        task.stage
                            ? `<span>${escapeHTML(task.stage)}</span>`
                            : ""
                    }

                    ${
                        task.priority
                            ? `<span>${escapeHTML(task.priority)}</span>`
                            : ""
                    }

                    ${
                        task.estimated_minutes
                            ? `<span>${task.estimated_minutes} min</span>`
                            : ""
                    }

                </div>

            </div>

        </label>
    `;
}

function renderResource(resource) {

    const url =
        String(resource?.url || "")
            .trim();

    if (
        !/^https?:\/\//i.test(url)
    ) {
        return `
            <div class="resource">
                <strong>
                    ${escapeHTML(
                        resource?.title ||
                        "Resource"
                    )}
                </strong>

                <span>
                    ${escapeHTML(
                        resource?.description || ""
                    )}
                </span>
            </div>
        `;
    }

    return `
        <a
            class="resource"
            href="${escapeAttribute(url)}"
            target="_blank"
            rel="noopener noreferrer"
        >
            <strong>
                ${escapeHTML(
                    resource?.title ||
                    "Open resource"
                )}
            </strong>

            <span>
                ${escapeHTML(
                    resource?.description || ""
                )}
            </span>
        </a>
    `;
}


/* =========================================================
   TASKS
========================================================= */

async function toggleTask(taskId, completed) {

    const business =
        getCurrentBusiness();

    if (!business?.checklist)
        return;

    const {
        error
    } =
        await supabaseClient
            .from("checklist_items")
            .update({
                completed,

                status:
                    completed
                        ? "completed"
                        : "todo",

                completed_at:
                    completed
                        ? new Date().toISOString()
                        : null,

                updated_at:
                    new Date().toISOString()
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

    const task =
        business.checklist
            .checklist_items
            .find(
                item =>
                    item.id === taskId
            );

    if (task) {

        task.completed =
            completed;

        task.status =
            completed
                ? "completed"
                : "todo";

        task.completed_at =
            completed
                ? new Date().toISOString()
                : null;
    }

    const progress =
        businessProgress(
            business
        );

    await supabaseClient
        .from("businesses")
        .update({
            status:
                progress >= 100
                    ? "launched"
                    : progress > 0
                        ? "building"
                        : "planning",

            updated_at:
                new Date().toISOString()
        })
        .eq(
            "id",
            business.id
        );

    renderWorkspace(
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

    const notes =
        $("#workspaceNotes")
            ?.value || "";

    const data =
        {
            ...(business.business_data || {}),
            notes
        };

    const {
        error
    } =
        await supabaseClient
            .from("businesses")
            .update({
                business_data:
                    data,

                updated_at:
                    new Date().toISOString()
            })
            .eq(
                "id",
                business.id
            );

    if (error) {

        console.error(
            "Notes error:",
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

async function toggleMilestone(index, completed) {

    const business =
        getCurrentBusiness();

    if (!business)
        return;

    const data =
        {
            ...(business.business_data || {})
        };

    const milestones =
        array(data.milestones)
            .map(item => ({
                ...item
            }));

    if (!milestones[index])
        return;

    milestones[index].completed =
        completed;

    data.milestones =
        milestones;

    const {
        error
    } =
        await supabaseClient
            .from("businesses")
            .update({
                business_data:
                    data,

                updated_at:
                    new Date().toISOString()
            })
            .eq(
                "id",
                business.id
            );

    if (error) {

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
   WORKSPACE PROBLEM SOLVER
========================================================= */

async function solveWorkspaceProblem() {

    const business =
        getCurrentBusiness();

    if (!business || state.problemBusy)
        return;

    const input =
        $("#problemInput");

    const question =
        input?.value.trim();

    if (!question) {
        notify(
            "Describe the problem first.",
            "warning"
        );
        return;
    }

    state.problemBusy = true;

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
        <div class="problem-response">
            Thinking through your workspace...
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

        response.innerHTML = `
            <div class="problem-response">
                ${escapeHTML(
                    result.answer
                )}

                ${
                    result.taskUpdate?.shouldAdd
                        ? `
                            <div style="
                                margin-top:15px;
                                padding-top:14px;
                                border-top:1px solid var(--border);
                            ">
                                <strong>
                                    Suggested task
                                </strong>

                                <p style="margin-top:5px;">
                                    ${escapeHTML(
                                        result.taskUpdate.title
                                    )}
                                </p>

                                <div style="margin-top:10px;">
                                    <button
                                        class="button secondary small"
                                        data-action="add-ai-task"
                                        data-title="${escapeAttribute(
                                            result.taskUpdate.title
                                        )}"
                                        data-description="${escapeAttribute(
                                            result.taskUpdate.description
                                        )}"
                                        data-priority="${escapeAttribute(
                                            result.taskUpdate.priority
                                        )}"
                                    >
                                        Add Task
                                    </button>
                                </div>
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
            <div class="problem-response">
                ${escapeHTML(
                    friendlyError(error)
                )}
            </div>
        `;

    } finally {

        state.problemBusy = false;

        setButtonLoading(
            button,
            false,
            "Solve Problem →"
        );
    }
}

async function addAITask(
    title,
    description,
    priority
) {

    const business =
        getCurrentBusiness();

    if (!business?.checklist)
        return;

    const tasks =
        array(
            business
                .checklist
                .checklist_items
        );

    const duplicate =
        tasks.some(
            task =>
                task.title
                    .toLowerCase() ===
                title
                    .toLowerCase()
        );

    if (duplicate) {

        notify(
            "That task already exists.",
            "warning"
        );

        return;
    }

    const nextPosition =
        tasks.length;

    const {
        error
    } =
        await supabaseClient
            .from("checklist_items")
            .insert({
                checklist_id:
                    business.checklist.id,

                title,

                description,

                position:
                    nextPosition,

                completed:
                    false,

                stage:
                    "Current",

                priority:
                    priority || "medium",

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
            "Add AI task error:",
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
   AI ASSISTANT
========================================================= */

async function askAssistant(question) {

    if (!state.user)
        return;

    if (
        state.assistantBusy ||
        !question.trim()
    ) {
        return;
    }

    const messages =
        $("#assistantMessages");

    addChatMessage(
        "user",
        question
    );

    state.assistantBusy = true;

    const button =
        $("#assistantButton");

    setButtonLoading(
        button,
        true,
        "Thinking..."
    );

    const loading =
        document.createElement("div");

    loading.className =
        "chat-message ai";

    loading.innerHTML = `
        <div class="message-label">
            Business Builder AI
        </div>

        <p>
            Thinking about your situation...
        </p>
    `;

    messages.appendChild(
        loading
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

        loading.remove();

        addChatMessage(
            "ai",
            result.answer
        );

        if (
            result.taskUpdate?.shouldAdd &&
            business
        ) {

            addChatMessage(
                "ai",
                `Suggested task: ${result.taskUpdate.title}`
            );
        }

    } catch (error) {

        loading.remove();

        addChatMessage(
            "ai",
            friendlyError(error)
        );

    } finally {

        state.assistantBusy = false;

        setButtonLoading(
            button,
            false,
            "Send →"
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

    const item =
        document.createElement("div");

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

        <p>${escapeHTML(message)}</p>
    `;

    container.appendChild(
        item
    );

    container.scrollTop =
        container.scrollHeight;
}


/* =========================================================
   PROFILE PAGE
========================================================= */

function renderProfile() {

    const container =
        $("#profileContent");

    if (!container)
        return;

    if (!state.user) {

        container.innerHTML = `
            <div class="empty-state panel">
                <div class="empty-state-icon">◎</div>
                <h3>Log in to see your profile</h3>
            </div>
        `;

        return;
    }

    const profile =
        state.profile || {};

    const name =
        state.user.user_metadata?.full_name ||
        profile.full_name ||
        "Business Builder User";

    container.innerHTML = `
        <div class="panel">

            <div class="form-grid">

                <div class="field">
                    <label>Name</label>
                    <input
                        id="profileName"
                        value="${escapeAttribute(name)}"
                    >
                </div>

                <div class="field">
                    <label>Email</label>
                    <input
                        value="${escapeAttribute(
                            state.user.email || ""
                        )}"
                        disabled
                    >
                </div>

            </div>

            <div class="form-grid">

                <div class="field">
                    <label>Starting budget</label>
                    <input
                        id="profileBudget"
                        type="number"
                        min="0"
                        value="${number(
                            profile.starting_budget
                        )}"
                    >
                </div>

                <div class="field">
                    <label>Available hours/day</label>
                    <input
                        id="profileTime"
                        type="number"
                        min="1"
                        max="24"
                        step=".5"
                        value="${number(
                            profile.available_time_per_day,
                            1
                        )}"
                    >
                </div>

            </div>

            <div class="field">
                <label>Skills</label>
                <input
                    id="profileSkills"
                    value="${escapeAttribute(
                        array(profile.skills).join(", ")
                    )}"
                >
            </div>

            <div class="field">
                <label>Interests</label>
                <input
                    id="profileInterests"
                    value="${escapeAttribute(
                        array(profile.interests).join(", ")
                    )}"
                >
            </div>

            <div class="form-grid">

                <div class="field">
                    <label>Business type</label>

                    <select id="profileType">
                        <option value="online">Online</option>
                        <option value="local">Local</option>
                        <option value="either">Either</option>
                    </select>
                </div>

                <div class="field">
                    <label>Experience</label>

                    <select id="profileExperience">
                        <option value="beginner">Beginner</option>
                        <option value="some">Some experience</option>
                        <option value="experienced">Experienced</option>
                    </select>
                </div>

            </div>

            <div class="field">
                <label>Goal</label>

                <select id="profileGoal">
                    <option value="side">Side income</option>
                    <option value="fulltime">Full-time business</option>
                    <option value="startup">Build a startup</option>
                    <option value="explore">Explore</option>
                </select>
            </div>

            <button
                class="button primary"
                data-action="save-profile"
            >
                Save Profile
            </button>

            <div style="
                margin-top:25px;
                padding-top:20px;
                border-top:1px solid var(--border);
            ">

                <p class="eyebrow">
                    ACCOUNT
                </p>

                <p class="muted" style="margin-top:5px;">
                    ${number(state.credits)} AI credits available
                </p>

            </div>

        </div>
    `;

    $("#profileType").value =
        profile.preferred_business_type ||
        "online";

    $("#profileExperience").value =
        profile.experience_level ||
        "beginner";

    $("#profileGoal").value =
        profile.goal ||
        "side";
}

async function saveProfile() {

    const {
        error
    } =
        await supabaseClient
            .from("profiles")
            .update({
                full_name:
                    text(
                        $("#profileName").value
                    ),

                starting_budget:
                    number(
                        $("#profileBudget").value
                    ),

                available_time_per_day:
                    number(
                        $("#profileTime").value,
                        1
                    ),

                skills:
                    splitList(
                        $("#profileSkills").value
                    ),

                interests:
                    splitList(
                        $("#profileInterests").value
                    ),

                preferred_business_type:
                    $("#profileType").value,

                experience_level:
                    $("#profileExperience").value,

                goal:
                    $("#profileGoal").value,

                updated_at:
                    new Date().toISOString()
            })
            .eq(
                "id",
                state.user.id
            );

    if (error) {

        notify(
            "Could not save profile.",
            "error"
        );

        return;
    }

    state.profile = {
        ...state.profile,

        full_name:
            $("#profileName").value,

        starting_budget:
            number(
                $("#profileBudget").value
            ),

        available_time_per_day:
            number(
                $("#profileTime").value,
                1
            ),

        skills:
            splitList(
                $("#profileSkills").value
            ),

        interests:
            splitList(
                $("#profileInterests").value
            ),

        preferred_business_type:
            $("#profileType").value,

        experience_level:
            $("#profileExperience").value,

        goal:
            $("#profileGoal").value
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

    const enabled =
        localStorage.getItem(
            "bb_reduce_motion"
        ) === "1";

    $("#reduceMotion").checked =
        enabled;

    document.body.classList.toggle(
        "reduce-motion",
        enabled
    );
}

function saveMotionPreference() {

    const enabled =
        $("#reduceMotion").checked;

    localStorage.setItem(
        "bb_reduce_motion",
        enabled ? "1" : "0"
    );

    document.body.classList.toggle(
        "reduce-motion",
        enabled
    );
}


/* =========================================================
   DISCOVER PROGRESS
========================================================= */

function updateDiscoverProgress() {

    const fields = [
        "#budget",
        "#time",
        "#skills",
        "#interests",
        "#vision",
        "#businessType",
        "#experience",
        "#goal"
    ];

    let filled = 0;

    fields.forEach(selector => {

        const element =
            $(selector);

        if (
            element &&
            String(element.value).trim()
        ) {
            filled++;
        }
    });

    const percent =
        Math.round(
            filled /
            fields.length *
            100
        );

    $("#formProgressText")
        .textContent =
            `${percent}%`;

    $("#formProgressBar")
        .style.width =
            `${percent}%`;
}


/* =========================================================
   PROFILE / AI SERIALIZATION
========================================================= */

function serializeBusinessForAI(business) {

    if (!business)
        return null;

    const items =
        array(
            business.checklist?.checklist_items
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

        businessData:
            business.business_data || {},

        progress:
            businessProgress(
                business
            ),

        tasks:
            items.map(task => ({
                title:
                    task.title,

                description:
                    task.description,

                stage:
                    task.stage,

                priority:
                    task.priority,

                completed:
                    task.completed,

                estimatedMinutes:
                    task.estimated_minutes
            }))
    };
}


/* =========================================================
   ACTION HANDLER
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

            switch (action) { case "open-plans":
    openPlans();
    break;

case "close-plans":
    closePlans();
    break;

                case "close-auth":
                    closeAuth();
                    break;

                case "switch-auth":
                    state.authMode =
                        state.authMode === "login"
                            ? "signup"
                            : "login";
                    updateAuthUI();
                    break;

                case "account":

                    if (state.user) {

                        $("#profileMenu")
                            .classList.toggle(
                                "hidden"
                            );

                    } else {

                        openAuth("login");
                    }

                    break;

                case "open-profile":

                    $("#profileMenu")
                        .classList.add(
                            "hidden"
                        );

                    showPage("profile");

                    break;

                case "logout":

                    $("#profileMenu")
                        .classList.add(
                            "hidden"
                        );

                    await logout();

                    break;

                case "home-login":

                    if (state.user) {
                        showPage("profile");
                    } else {
                        openAuth("login");
                    }

                    break;

                case "start-building":
                    showPage("discover");
                    break;

                case "retry-analysis":

                    $("#discoverForm")
                        .requestSubmit();

                    break;

                case "explore":
                    exploreOpportunity(
                        actionElement.dataset.id
                    );
                    break;

                case "close-opportunity":
                    closeOpportunityModal();
                    break;

                case "save-opportunity":

                    await saveOpportunity(
                        actionElement.dataset.id
                    );

                    break;

                case "build-business":

                    await buildBusiness(
                        actionElement.dataset.id
                    );

                    break;

                case "open-workspace":

                    state.currentBusinessId =
                        actionElement.dataset.id;

                    renderWorkspace(
                        actionElement.dataset.id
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

                case "add-ai-task":

                    await addAITask(
                        actionElement.dataset.title,
                        actionElement.dataset.description,
                        actionElement.dataset.priority
                    );

                    break;

                case "assistant-question":

                    showPage("assistant");

                    $("#assistantInput").value =
                        actionElement.dataset.question;

                    $("#assistantForm")
                        .requestSubmit();

                    break;

                case "save-profile":

                    await saveProfile();

                    break;
            }

        } catch (error) {

            console.error(
                "Action error:",
                error
            );

            notify(
                friendlyError(error),
                "error"
            );
        }
    }
);


/* =========================================================
   PAGE BUTTONS
========================================================= */

$$(".nav-item").forEach(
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
   FORMS / INPUT EVENTS
========================================================= */

const authForm = $("#authForm");

if (authForm) {
    authForm.addEventListener(
        "submit",
        handleAuth
    );
};

$("#discoverForm")
    .addEventListener(
        "submit",
        analyzeOpportunities
    );

$("#assistantForm")
    .addEventListener(
        "submit",
        event => {

            event.preventDefault();

            const input =
                $("#assistantInput");

            const question =
                input.value.trim();

            if (!question)
                return;

            input.value = "";

            askAssistant(
                question
            );
        }
    );

$("#reduceMotion")
    .addEventListener(
        "change",
        saveMotionPreference
    );

[
    "#budget",
    "#time",
    "#skills",
    "#interests",
    "#vision",
    "#businessType",
    "#experience",
    "#goal"
].forEach(selector => {

    $(selector)?.addEventListener(
        "input",
        updateDiscoverProgress
    );

    $(selector)?.addEventListener(
        "change",
        updateDiscoverProgress
    );
});


document.addEventListener(
    "change",
    event => {

        const taskCheckbox =
            event.target.closest(
                "[data-task-id]"
            );

        if (!taskCheckbox)
            return;

        toggleTask(
            taskCheckbox.dataset.taskId,
            taskCheckbox.checked
        );
    }
);


/* =========================================================
   CLOSE MENUS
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
                ?.classList.add("hidden");
        }
    }
);


/* =========================================================
   START
========================================================= */

initialize();