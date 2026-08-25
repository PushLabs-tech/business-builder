// ==========================================
// BUSINESS BUILDER — SCRIPT.JS
// PART 1 — CORE APP + AUTH
// ==========================================

const SUPABASE_URL =
    "https://yqhsnktcfnwrjhrokmht.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_tmucuDSmWK0bUWIi9BUggA_5ydIEClk";

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );


// ==========================================
// GLOBAL STATE
// ==========================================

let currentSession = null;
let authMode = "login";

let appState = {
    lastAnalysis: null,
    selectedOpportunity: null
};


// ==========================================
// PROTECTED PAGES
// ==========================================

const protectedPages = [
    "discover",
    "businesses",
    "assistant",
    "profile",
    "settings"
];


// ==========================================
// PAGE NAVIGATION
// ==========================================

async function showPage(pageName) {

    if (protectedPages.includes(pageName)) {

        const {
            data: { session }
        } = await supabaseClient.auth.getSession();

        if (!session) {

            openAuth("login");

            showAuthMessage(
                "Please log in to access this section."
            );

            return;
        }
    }


    document
        .querySelectorAll(".page")
        .forEach(function(page) {

            page.classList.remove(
                "active-page"
            );

        });


    const page =
        document.getElementById(
            "page-" + pageName
        );


    if (page) {
        page.classList.add(
            "active-page"
        );
    }


    document
        .querySelectorAll(".nav-item")
        .forEach(function(item) {

            item.classList.remove(
                "active"
            );

        });


    const nav =
        document.getElementById(
            "nav-" + pageName
        );


    if (nav) {
        nav.classList.add(
            "active"
        );
    }


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });


    if (pageName === "profile") {
        renderProfile();
    }
}


// ==========================================
// AUTH MODAL
// ==========================================

function openAuth(mode = "login") {

    authMode = mode;

    const modal =
        document.getElementById(
            "authModal"
        );

    if (!modal) return;

    modal.classList.remove(
        "hidden"
    );

    updateAuthUI();
}


function closeAuth() {

    const modal =
        document.getElementById(
            "authModal"
        );

    if (!modal) return;

    modal.classList.add(
        "hidden"
    );

    clearAuthFields();
}


function clearAuthFields() {

    const email =
        document.getElementById(
            "authEmail"
        );

    const password =
        document.getElementById(
            "authPassword"
        );

    const name =
        document.getElementById(
            "signupName"
        );


    if (email) email.value = "";

    if (password) password.value = "";

    if (name) name.value = "";

    showAuthMessage("");
}


function switchAuthMode() {

    authMode =
        authMode === "login"
            ? "signup"
            : "login";

    updateAuthUI();
}


function updateAuthUI() {

    const title =
        document.getElementById(
            "authTitle"
        );

    const subtitle =
        document.getElementById(
            "authSubtitle"
        );

    const buttonText =
        document.getElementById(
            "authButtonText"
        );

    const switchButton =
        document.getElementById(
            "authSwitch"
        );

    const nameContainer =
        document.getElementById(
            "signupNameContainer"
        );


    if (!title ||
        !subtitle ||
        !buttonText ||
        !switchButton ||
        !nameContainer) {

        return;
    }


    if (authMode === "login") {

        title.textContent =
            "Welcome back";

        subtitle.textContent =
            "Log in to your Business Builder account.";

        buttonText.textContent =
            "Log In";

        switchButton.textContent =
            "Don't have an account? Sign up";

        nameContainer.classList.add(
            "hidden"
        );

    } else {

        title.textContent =
            "Create your account";

        subtitle.textContent =
            "Start building your future business.";

        buttonText.textContent =
            "Create Account";

        switchButton.textContent =
            "Already have an account? Log in";

        nameContainer.classList.remove(
            "hidden"
        );
    }


    showAuthMessage("");
}


function showAuthMessage(message) {

    const element =
        document.getElementById(
            "authMessage"
        );

    if (element) {
        element.textContent =
            message;
    }
}


// ==========================================
// LOGIN / SIGNUP
// ==========================================

async function handleAuth() {

    const email =
        document.getElementById(
            "authEmail"
        )?.value.trim();

    const password =
        document.getElementById(
            "authPassword"
        )?.value;


    if (!email || !password) {

        showAuthMessage(
            "Please enter your email and password."
        );

        return;
    }


    showAuthMessage(
        authMode === "signup"
            ? "Creating your account..."
            : "Logging you in..."
    );


    try {

        if (authMode === "signup") {

            const name =
                document.getElementById(
                    "signupName"
                )?.value.trim();


            const {
                data,
                error
            } =
                await supabaseClient.auth.signUp({

                    email: email,

                    password: password,

                    options: {
                        data: {
                            name:
                                name ||
                                "Business Builder User"
                        }
                    }

                });


            if (error) {
                throw error;
            }


            if (data.session) {

                showAuthMessage(
                    "Account created!"
                );

                setTimeout(
                    closeAuth,
                    700
                );

            } else {

                showAuthMessage(
                    "Account created. Check your email to verify it."
                );
            }

            return;
        }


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


        if (data.session) {

            showAuthMessage(
                "Login successful!"
            );

            setTimeout(
                closeAuth,
                500
            );
        }

    } catch (error) {

        console.error(
            "Authentication error:",
            error
        );

        showAuthMessage(
            error.message ||
            "Authentication failed."
        );
    }
}


// ==========================================
// AUTH INITIALIZATION
// ==========================================

async function initializeAuth() {

    try {

        const {
            data,
            error
        } =
            await supabaseClient.auth.getSession();


        if (error) {
            throw error;
        }


        currentSession =
            data.session || null;


        updateEntireAuthUI(
            currentSession
        );

    } catch (error) {

        console.error(
            "Auth initialization failed:",
            error
        );
    }
}


// ==========================================
// AUTH STATE LISTENER
// ==========================================

supabaseClient.auth.onAuthStateChange(
    function(event, session) {

        console.log(
            "Supabase auth:",
            event
        );


        currentSession =
            session || null;


        updateEntireAuthUI(
            currentSession
        );
    }
);


// ==========================================
// UPDATE AUTH UI
// ==========================================

function updateEntireAuthUI(session) {

    updateTopProfileButton(
        session
    );

    updateHomeLoginButton(
        session
    );

    updateProfilePage(
        session
    );
}


// ==========================================
// TOP PROFILE BUTTON
// ==========================================

function updateTopProfileButton(
    session
) {

    const button =
        document.querySelector(
            ".profile-button"
        );


    if (!button) return;


    if (session) {

        button.innerHTML = `
            <span>👤</span>
            <span>Account</span>
        `;

        button.onclick =
            openProfile;

    } else {

        button.innerHTML = `
            <span>🔐</span>
            <span>Log In</span>
        `;

        button.onclick =
            function() {

                openAuth("login");

            };
    }
}


// ==========================================
// HOME LOGIN BUTTON
// ==========================================

function updateHomeLoginButton(
    session
) {

    const button =
        document.querySelector(
            ".welcome .secondary-button"
        );


    if (!button) return;


    if (session) {

        button.textContent =
            "Open Account 👤";

        button.onclick =
            openProfile;

    } else {

        button.textContent =
            "Log In";

        button.onclick =
            function() {

                openAuth("login");

            };
    }
}


// ==========================================
// PROFILE
// ==========================================

async function openProfile() {

    const {
        data: { session }
    } =
        await supabaseClient.auth.getSession();


    if (!session) {

        openAuth("login");

        showAuthMessage(
            "Please log in to open your profile."
        );

        return;
    }


    showPage("profile");
}


function updateProfilePage(
    session
) {

    if (!session) return;

    renderProfile();
}


function renderProfile() {

    if (!currentSession) return;


    const user =
        currentSession.user;


    const profilePage =
        document.getElementById(
            "page-profile"
        );


    if (!profilePage) return;


    const name =
        user.user_metadata?.name ||
        "Business Builder";


    const email =
        user.email ||
        "No email";


    profilePage.innerHTML = `

        <div class="page-header">

            <p class="eyebrow">
                YOUR INFORMATION
            </p>

            <h2>
                Welcome,
                ${escapeHTML(name)}
            </h2>

            <p>
                Manage your Business Builder account
                and personal business profile.
            </p>

        </div>

        <div class="form-card">

            <div class="form-section">

                <h3>👤 Account</h3>

                <label>Name</label>

                <input
                    type="text"
                    value="${escapeHTML(name)}"
                    disabled
                >

                <label>Email</label>

                <input
                    type="email"
                    value="${escapeHTML(email)}"
                    disabled
                >

            </div>

            <div class="form-section">

                <h3>💎 Current Plan</h3>

                <div class="business-card">

                    <h3>Free</h3>

                    <p>
                        Your current Business Builder plan.
                    </p>

                    <p>
                        Business discovery and basic
                        tools are available.
                    </p>

                    <button
                        class="primary-button"
                        onclick="showPlans()"
                    >
                        View Pro & Max 🚀
                    </button>

                </div>

            </div>

            <div class="form-section">

                <h3>🚪 Account</h3>

                <button
                    class="secondary-button"
                    onclick="logout()"
                >
                    Log Out
                </button>

            </div>

        </div>
    `;
}


// ==========================================
// LOGOUT
// ==========================================

async function logout() {

    try {

        const {
            error
        } =
            await supabaseClient.auth.signOut();


        if (error) {
            throw error;
        }


        appState.lastAnalysis =
            null;

        appState.selectedOpportunity =
            null;

        showPage("home");

    } catch (error) {

        console.error(
            "Logout failed:",
            error
        );
    }
}


// ==========================================
// PLANS PLACEHOLDER
// ==========================================

function showPlans() {

    alert(
        "BUSINESS BUILDER\n\n" +
        "FREE\n" +
        "Business discovery + basic tools\n\n" +
        "PRO\n" +
        "Advanced business analysis\n\n" +
        "MAX\n" +
        "Advanced AI business systems\n\n" +
        "Payments are coming later."
    );
}


// ==========================================
// SECURITY HELPER
// ==========================================

function escapeHTML(value) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


// ==========================================
// START APPLICATION
// ==========================================

initializeAuth();
// ==========================================
// BUSINESS BUILDER — PART 2
// DISCOVER + AI ANALYSIS CONNECTION
// ==========================================


// ==========================================
// ANALYSIS STATE
// ==========================================

let analysisInProgress = false;


// ==========================================
// READ DISCOVER FORM
// ==========================================

function getDiscoverInput() {

    const budgetElement =
        document.getElementById("budget");

    const skillsElement =
        document.getElementById("skills");

    const interestsElement =
        document.getElementById("interests");

    const timeElement =
        document.getElementById("time");

    const typeElement =
        document.getElementById("type");

    const experienceElement =
        document.getElementById("experience");

    const goalElement =
        document.getElementById("goal");


    if (
        !budgetElement ||
        !skillsElement ||
        !interestsElement ||
        !timeElement ||
        !typeElement ||
        !experienceElement ||
        !goalElement
    ) {

        throw new Error(
            "The Discover form could not be found."
        );
    }


    const startingBudget =
        Number(
            budgetElement.value
        );


    const skills =
        parseUserList(
            skillsElement.value
        );


    const interests =
        parseUserList(
            interestsElement.value
        );


    const availableTimePerDay =
        Number(
            timeElement.value
        );


    const preferredBusinessType =
        typeElement.value;


    const experienceLevel =
        experienceElement.value;


    const goal =
        goalElement.value;


    return {

        startingBudget,

        skills,

        interests,

        availableTimePerDay,

        preferredBusinessType,

        experienceLevel,

        goal

    };
}


// ==========================================
// CONVERT TEXT INTO CLEAN LIST
// ==========================================

function parseUserList(value) {

    if (
        typeof value !== "string" ||
        !value.trim()
    ) {

        return [];
    }


    return value
        .split(",")
        .map(function(item) {

            return item.trim();

        })
        .filter(function(item) {

            return item.length > 0;

        })
        .slice(0, 20);
}


// ==========================================
// VALIDATE USER INPUT
// ==========================================

function validateDiscoverInput(
    input
) {

    const problems = [];


    if (
        !Number.isFinite(
            input.startingBudget
        ) ||
        input.startingBudget < 0
    ) {

        problems.push(
            "Please choose a valid starting budget."
        );
    }


    if (
        input.skills.length === 0
    ) {

        problems.push(
            "Tell us at least one skill."
        );
    }


    if (
        input.interests.length === 0
    ) {

        problems.push(
            "Tell us at least one interest."
        );
    }


    if (
        !Number.isFinite(
            input.availableTimePerDay
        ) ||
        input.availableTimePerDay <= 0
    ) {

        problems.push(
            "Please choose your available time."
        );
    }


    if (
        !input.preferredBusinessType
    ) {

        problems.push(
            "Please choose a business type."
        );
    }


    if (
        !input.experienceLevel
    ) {

        problems.push(
            "Please choose your experience level."
        );
    }


    if (!input.goal) {

        problems.push(
            "Please choose your goal."
        );
    }


    return problems;
}


// ==========================================
// MAIN DISCOVER FUNCTION
// ==========================================

async function findBusinesses() {

    if (!currentSession) {

        openAuth("login");

        showAuthMessage(
            "Please log in before analyzing opportunities."
        );

        return;
    }


    if (analysisInProgress) {

        return;
    }


    let input;


    try {

        input =
            getDiscoverInput();

    } catch (error) {

        console.error(
            error
        );

        alert(
            "The Discover form could not be read."
        );

        return;
    }


    const problems =
        validateDiscoverInput(
            input
        );


    if (
        problems.length > 0
    ) {

        alert(
            problems.join("\n")
        );

        return;
    }


    analysisInProgress =
        true;


    const button =
        document.querySelector(
            "#page-discover .full-button"
        );


    const originalButtonText =
        button
            ? button.textContent
            : "";


    if (button) {

        button.disabled =
            true;

        button.textContent =
            "Analyzing your profile...";
    }


    showAnalysisLoading();


    try {

        const result =
            await requestBusinessAnalysis(
                input
            );


        if (!result) {

            throw new Error(
                "No analysis was returned."
            );
        }


        appState.lastAnalysis =
            result;


        renderAnalysisResults(
            result,
            input
        );

    } catch (error) {

        console.error(
            "Business analysis failed:",
            error
        );


        showAnalysisError(
            error
        );

    } finally {

        analysisInProgress =
            false;


        if (button) {

            button.disabled =
                false;

            button.textContent =
                originalButtonText ||
                "Analyze My Opportunities 🚀";
        }
    }
}


// ==========================================
// CALL SUPABASE EDGE FUNCTION
// ==========================================

async function requestBusinessAnalysis(
    input
) {

    const {
        data: {
            session
        }
    } =
        await supabaseClient.auth.getSession();


    if (!session) {

        throw new Error(
            "Your session has expired. Please log in again."
        );
    }


    const response =
        await fetch(
            SUPABASE_URL +
            "/functions/v1/analyze-business",
            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json",

                    "Authorization":
                        "Bearer " +
                        session.access_token,

                    "apikey":
                        SUPABASE_PUBLISHABLE_KEY
                },

                body: JSON.stringify({

                    startingBudget:
                        input.startingBudget,

                    skills:
                        input.skills,

                    interests:
                        input.interests,

                    availableTimePerDay:
                        input.availableTimePerDay,

                    preferredBusinessType:
                        input.preferredBusinessType,

                    experienceLevel:
                        input.experienceLevel,

                    goal:
                        input.goal
                })
            }
        );


    let data;


    try {

        data =
            await response.json();

    } catch {

        throw new Error(
            "The server returned an invalid response."
        );
    }


    if (!response.ok) {

        const serverMessage =
            data?.error?.message ||
            "The business analysis server returned an error.";

        throw new Error(
            serverMessage
        );
    }


    if (
        data &&
        data.ok === false
    ) {

        throw new Error(
            data.error?.message ||
            "Business analysis failed."
        );
    }


    return data;
}


// ==========================================
// LOADING UI
// ==========================================

function showAnalysisLoading() {

    const results =
        document.getElementById(
            "results"
        );


    const businessCards =
        document.getElementById(
            "businessCards"
        );


    if (!results ||
        !businessCards) {

        return;
    }


    results.classList.remove(
        "hidden"
    );


    businessCards.innerHTML = `

        <div class="business-card">

            <h3>
                🧠 Analyzing your profile...
            </h3>

            <p>
                Business Builder is comparing your
                skills, interests, budget, available
                time and goals.
            </p>

            <p>
                We're looking for opportunities that
                actually fit you rather than showing
                generic recommendations.
            </p>

            <div class="coming-soon">
                Building personalized analysis...
            </div>

        </div>

    `;


    results.scrollIntoView({
        behavior: "smooth"
    });
}


// ==========================================
// ERROR UI
// ==========================================

function showAnalysisError(
    error
) {

    const results =
        document.getElementById(
            "results"
        );


    const businessCards =
        document.getElementById(
            "businessCards"
        );


    if (!results ||
        !businessCards) {

        alert(
            error.message ||
            "Something went wrong."
        );

        return;
    }


    results.classList.remove(
        "hidden"
    );


    businessCards.innerHTML = `

        <div class="business-card">

            <h3>
                ⚠️ Analysis unavailable
            </h3>

            <p>
                ${escapeHTML(
                    error.message ||
                    "Something went wrong while analyzing your profile."
                )}
            </p>

            <button
                class="primary-button"
                onclick="findBusinesses()"
            >
                Try Again
            </button>

        </div>

    `;


    results.scrollIntoView({
        behavior: "smooth"
    });
}


// ==========================================
// RESULTS CONTAINER
// ==========================================

function renderAnalysisResults(
    result,
    input
) {

    const results =
        document.getElementById(
            "results"
        );


    const businessCards =
        document.getElementById(
            "businessCards"
        );


    if (!results ||
        !businessCards) {

        return;
    }


    results.classList.remove(
        "hidden"
    );


    const opportunities =
        Array.isArray(
            result.opportunities
        )
            ? result.opportunities
            : [];


    if (
        opportunities.length === 0
    ) {

        businessCards.innerHTML = `

            <div class="business-card">

                <h3>
                    🧠 Your profile was received
                </h3>

                <p>
                    Business Builder successfully
                    analyzed your information.
                </p>

                <p>
                    The AI opportunity engine is not
                    connected yet, so there are no
                    recommendations to display.
                </p>

            </div>

        `;

        results.scrollIntoView({
            behavior: "smooth"
        });

        return;
    }


    businessCards.innerHTML = "";


    opportunities.forEach(
        function(opportunity, index) {

            const card =
                createOpportunityCard(
                    opportunity,
                    index,
                    input
                );


            businessCards.appendChild(
                card
            );
        }
    );


    results.scrollIntoView({
        behavior: "smooth"
    });
}


// ==========================================
// CREATE OPPORTUNITY CARD
// ==========================================

function createOpportunityCard(
    opportunity,
    index,
    input
) {

    const card =
        document.createElement(
            "div"
        );


    card.className =
        "business-card opportunity-card";


    const title =
        safeText(
            opportunity.title,
            "Untitled opportunity"
        );


    const summary =
        safeText(
            opportunity.summary,
            "No summary provided."
        );


    const complexity =
        safeText(
            opportunity.estimatedStartComplexity,
            "Unknown"
        );


    const whyItFits =
        Array.isArray(
            opportunity.whyItFits
        )
            ? opportunity.whyItFits
            : [];


    const skills =
        Array.isArray(
            opportunity.requiredSkills
        )
            ? opportunity.requiredSkills
            : [];


    const nextSteps =
        Array.isArray(
            opportunity.suggestedNextSteps
        )
            ? opportunity.suggestedNextSteps
            : [];


    const whyHTML =
        whyItFits
            .slice(0, 6)
            .map(function(item) {

                return `
                    <li>
                        ${escapeHTML(item)}
                    </li>
                `;

            })
            .join("");


    const skillsHTML =
        skills
            .slice(0, 10)
            .map(function(item) {

                return `
                    <span class="coming-soon">
                        ${escapeHTML(item)}
                    </span>
                `;

            })
            .join(" ");


    const stepsHTML =
        nextSteps
            .slice(0, 7)
            .map(function(item) {

                return `
                    <li>
                        ${escapeHTML(item)}
                    </li>
                `;

            })
            .join("");


    card.innerHTML = `

        <p class="eyebrow">
            OPPORTUNITY ${index + 1}
        </p>

        <h3>
            ${escapeHTML(title)}
        </h3>

        <p>
            ${escapeHTML(summary)}
        </p>

        <p>
            <strong>
                Starting complexity:
            </strong>

            ${escapeHTML(complexity)}
        </p>

        ${
            whyHTML
                ? `
                    <h4>
                        Why this fits you
                    </h4>

                    <ul>
                        ${whyHTML}
                    </ul>
                `
                : ""
        }

        ${
            skillsHTML
                ? `
                    <h4>
                        Skills involved
                    </h4>

                    <div>
                        ${skillsHTML}
                    </div>
                `
                : ""
        }

        ${
            stepsHTML
                ? `
                    <h4>
                        Suggested next steps
                    </h4>

                    <ol>
                        ${stepsHTML}
                    </ol>
                `
                : ""
        }

        <button
            class="primary-button"
            onclick="selectOpportunity(${index})"
        >
            Explore This Business 🚀
        </button>

    `;


    return card;
}


// ==========================================
// SELECT OPPORTUNITY
// ==========================================

function selectOpportunity(
    index
) {

    const analysis =
        appState.lastAnalysis;


    if (!analysis ||
        !Array.isArray(
            analysis.opportunities
        )) {

        return;
    }


    const opportunity =
        analysis.opportunities[index];


    if (!opportunity) {

        return;
    }


    appState.selectedOpportunity =
        opportunity;


    showOpportunityDetails(
        opportunity
    );
}


// ==========================================
// OPPORTUNITY DETAILS
// ==========================================

function showOpportunityDetails(
    opportunity
) {

    const title =
        safeText(
            opportunity.title,
            "Business Opportunity"
        );


    const summary =
        safeText(
            opportunity.summary,
            ""
        );


    const why =
        Array.isArray(
            opportunity.whyItFits
        )
            ? opportunity.whyItFits
            : [];


    const steps =
        Array.isArray(
            opportunity.suggestedNextSteps
        )
            ? opportunity.suggestedNextSteps
            : [];


    const skills =
        Array.isArray(
            opportunity.requiredSkills
        )
            ? opportunity.requiredSkills
            : [];


    let message =
        title +
        "\n\n" +
        summary +
        "\n\n";


    if (why.length) {

        message +=
            "WHY IT FITS YOU\n";

        why.forEach(
            function(item) {

                message +=
                    "• " +
                    item +
                    "\n";
            }
        );

        message += "\n";
    }


    if (skills.length) {

        message +=
            "SKILLS\n";

        message +=
            skills.join(", ") +
            "\n\n";
    }


    if (steps.length) {

        message +=
            "NEXT STEPS\n";

        steps.forEach(
            function(item, index) {

                message +=
                    (index + 1) +
                    ". " +
                    item +
                    "\n";
            }
        );
    }


    alert(message);
}


// ==========================================
// SAFE TEXT
// ==========================================

function safeText(
    value,
    fallback = ""
) {

    if (
        typeof value !== "string"
    ) {

        return fallback;
    }


    return value.trim() ||
        fallback;
}
// ============================================================
// BUSINESS BUILDER — PART 3A
// CORE DATA + PROFILE + AI-READY ANALYSIS ENGINE
// ============================================================

const BB_STORAGE_KEY = "business_builder_data";

let bbData = {
    savedOpportunities: [],
    businesses: [],
    analyses: [],
    assistantMessages: [],
    preferences: {}
};


// ============================================================
// LOCAL STORAGE
// ============================================================

function bbLoadData() {
    try {
        const saved = localStorage.getItem(BB_STORAGE_KEY);

        if (saved) {
            const parsed = JSON.parse(saved);

            if (parsed && typeof parsed === "object") {
                bbData = {
                    ...bbData,
                    ...parsed
                };
            }
        }
    } catch (error) {
        console.error(
            "Business Builder storage error:",
            error
        );
    }
}


function bbSaveData() {
    try {
        localStorage.setItem(
            BB_STORAGE_KEY,
            JSON.stringify(bbData)
        );
    } catch (error) {
        console.error(
            "Could not save Business Builder data:",
            error
        );
    }
}


// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function bbText(value, fallback = "") {
    if (
        value === null ||
        value === undefined
    ) {
        return fallback;
    }

    return String(value).trim() || fallback;
}


function bbList(value) {
    if (!Array.isArray(value)) {
        return [];
    }

    return [
        ...new Set(
            value
                .map(item =>
                    String(item).trim()
                )
                .filter(Boolean)
        )
    ];
}


function bbNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : fallback;
}


function bbClamp(value, min, max) {
    return Math.min(
        Math.max(value, min),
        max
    );
}


function bbId(prefix = "item") {
    return (
        prefix +
        "-" +
        Date.now() +
        "-" +
        Math.random()
            .toString(36)
            .slice(2, 8)
    );
}


function bbCurrency(value) {
    return "₹" +
        bbNumber(value)
            .toLocaleString("en-IN");
}


// ============================================================
// GET USER'S DISCOVER DATA
// ============================================================

function bbGetUserProfile() {

    /*
     * This function tries to use the existing
     * Discover form created in Parts 1–2.
     *
     * We don't hardcode a business idea here.
     * The user's actual answers become the profile.
     */

    let input = {};

    try {

        if (
            typeof getDiscoverInput ===
            "function"
        ) {
            input = getDiscoverInput() || {};
        }

    } catch (error) {

        console.warn(
            "Could not read Discover input:",
            error
        );
    }


    const profile = {

        startingBudget:
            bbNumber(
                input.startingBudget,
                0
            ),

        skills:
            bbList(
                input.skills
            ),

        interests:
            bbList(
                input.interests
            ),

        availableTimePerDay:
            bbNumber(
                input.availableTimePerDay,
                0
            ),

        preferredBusinessType:
            bbText(
                input.preferredBusinessType,
                "not specified"
            ),

        experienceLevel:
            bbText(
                input.experienceLevel,
                "beginner"
            ),

        goal:
            bbText(
                input.goal,
                "build a profitable business"
            )

    };


    return profile;
}


// ============================================================
// ANALYZE USER CONSTRAINTS
// ============================================================

function bbAnalyzeConstraints(profile) {

    const budget =
        profile.startingBudget;

    const time =
        profile.availableTimePerDay;


    return {

        lowBudget:
            budget < 5000,

        mediumBudget:
            budget >= 5000 &&
            budget < 50000,

        highBudget:
            budget >= 50000,

        veryLimitedTime:
            time > 0 &&
            time <= 1,

        limitedTime:
            time > 1 &&
            time <= 2,

        flexibleTime:
            time > 2,

        beginner:
            profile.experienceLevel
                .toLowerCase()
                .includes("begin"),

        online:
            profile.preferredBusinessType
                .toLowerCase()
                .includes("online"),

        local:
            profile.preferredBusinessType
                .toLowerCase()
                .includes("local")

    };
}


// ============================================================
// BUILD AI CONTEXT
// ============================================================

function bbBuildAIContext(profile) {

    const constraints =
        bbAnalyzeConstraints(
            profile
        );


    return {

        user: {

            budget:
                profile.startingBudget,

            budgetFormatted:
                bbCurrency(
                    profile.startingBudget
                ),

            skills:
                profile.skills,

            interests:
                profile.interests,

            availableTimePerDay:
                profile.availableTimePerDay,

            preferredBusinessType:
                profile.preferredBusinessType,

            experienceLevel:
                profile.experienceLevel,

            goal:
                profile.goal

        },

        constraints,

        instructions: {

            personalize:
                true,

            avoidGenericIdeas:
                true,

            respectBudget:
                true,

            respectTime:
                true,

            useExistingSkills:
                true,

            considerInterests:
                true,

            identifySkillGaps:
                true,

            considerCompetition:
                true,

            considerCustomerAcquisition:
                true,

            considerScalability:
                true,

            explainReasoning:
                true

        }

    };
}


// ============================================================
// AI RESPONSE FORMAT
// ============================================================

function bbExpectedOpportunityFormat() {

    return {

        title:
            "string",

        summary:
            "string",

        fitScore:
            "number 0-100",

        whyItFits:
            ["reason 1", "reason 2"],

        requiredSkills:
            ["skill"],

        estimatedStartComplexity:
            "low | medium | high",

        estimatedStartupCost:
            "string",

        estimatedTimeRequirement:
            "string",

        revenueModel:
            "string",

        targetCustomer:
            "string",

        competition:
            "string",

        risks:
            ["risk"],

        skillGaps:
            ["skill gap"],

        firstCustomerStrategy:
            "string",

        growthPotential:
            "string",

        suggestedNextSteps:
            ["step 1", "step 2"],

        launchPlan:
            [
                "day 1 task",
                "day 2 task",
                "day 3 task"
            ]

    };
}


// ============================================================
// VALIDATE AI OPPORTUNITY
// ============================================================

function bbValidateOpportunity(
    opportunity
) {

    if (
        !opportunity ||
        typeof opportunity !== "object"
    ) {
        return false;
    }


    if (
        !bbText(
            opportunity.title
        )
    ) {
        return false;
    }


    if (
        !bbText(
            opportunity.summary
        )
    ) {
        return false;
    }


    return true;
}


// ============================================================
// NORMALIZE AI OPPORTUNITY
// ============================================================

function bbNormalizeOpportunity(
    opportunity,
    index
) {

    if (
        !bbValidateOpportunity(
            opportunity
        )
    ) {
        return null;
    }


    return {

        id:
            opportunity.id ||
            bbId("opportunity"),

        title:
            bbText(
                opportunity.title,
                "Untitled Opportunity"
            ),

        summary:
            bbText(
                opportunity.summary
            ),

        fitScore:
            bbClamp(
                bbNumber(
                    opportunity.fitScore,
                    0
                ),
                0,
                100
            ),

        whyItFits:
            bbList(
                opportunity.whyItFits
            ),

        requiredSkills:
            bbList(
                opportunity.requiredSkills
            ),

        estimatedStartComplexity:
            bbText(
                opportunity.estimatedStartComplexity,
                "unknown"
            ),

        estimatedStartupCost:
            bbText(
                opportunity.estimatedStartupCost,
                "Not specified"
            ),

        estimatedTimeRequirement:
            bbText(
                opportunity.estimatedTimeRequirement,
                "Not specified"
            ),

        revenueModel:
            bbText(
                opportunity.revenueModel,
                "Not specified"
            ),

        targetCustomer:
            bbText(
                opportunity.targetCustomer,
                "Not specified"
            ),

        competition:
            bbText(
                opportunity.competition,
                "Not specified"
            ),

        risks:
            bbList(
                opportunity.risks
            ),

        skillGaps:
            bbList(
                opportunity.skillGaps
            ),

        firstCustomerStrategy:
            bbText(
                opportunity.firstCustomerStrategy
            ),

        growthPotential:
            bbText(
                opportunity.growthPotential
            ),

        suggestedNextSteps:
            bbList(
                opportunity.suggestedNextSteps
            ),

        launchPlan:
            bbList(
                opportunity.launchPlan
            )

    };
}


// ============================================================
// PREPARE ANALYSIS
// ============================================================

function bbPrepareAnalysis() {

    const profile =
        bbGetUserProfile();

    const context =
        bbBuildAIContext(
            profile
        );


    return {

        profile,

        context,

        expectedFormat:
            bbExpectedOpportunityFormat(),

        createdAt:
            new Date().toISOString()

    };
}


// ============================================================
// INITIALIZE
// ============================================================

bbLoadData();

console.log(
    "Business Builder Part 3A loaded."
);
// ============================================================
// BUSINESS BUILDER — PART 3B
// OPPORTUNITIES + SAVING + BUSINESS WORKSPACE
// ============================================================


// ============================================================
// SAVE AN OPPORTUNITY
// ============================================================

function bbSaveOpportunity(opportunity) {

    if (!opportunity) return false;

    const existing =
        bbData.savedOpportunities.find(
            item => item.id === opportunity.id
        );

    if (existing) {

        bbData.savedOpportunities =
            bbData.savedOpportunities.filter(
                item => item.id !== opportunity.id
            );

        bbSaveData();

        return false;
    }

    bbData.savedOpportunities.push({
        ...opportunity,
        savedAt: new Date().toISOString()
    });

    bbSaveData();

    return true;
}


// ============================================================
// CHECK IF OPPORTUNITY IS SAVED
// ============================================================

function bbIsSaved(id) {

    return bbData.savedOpportunities.some(
        item => item.id === id
    );
}


// ============================================================
// GET SAVED OPPORTUNITY
// ============================================================

function bbGetSavedOpportunity(id) {

    return bbData.savedOpportunities.find(
        item => item.id === id
    ) || null;
}


// ============================================================
// SAVE ANALYSIS
// ============================================================

function bbSaveAnalysis(
    profile,
    opportunities
) {

    const analysis = {

        id:
            bbId("analysis"),

        createdAt:
            new Date().toISOString(),

        profile: {
            ...profile
        },

        opportunities:
            opportunities.map(
                item => ({ ...item })
            )
    };


    bbData.analyses.unshift(
        analysis
    );


    // Keep only the latest 20 analyses.
    bbData.analyses =
        bbData.analyses.slice(
            0,
            20
        );


    bbSaveData();
}


// ============================================================
// NORMALIZE COMPLETE AI RESULT
// ============================================================

function bbNormalizeAnalysis(
    response,
    profile
) {

    if (
        !response ||
        typeof response !== "object"
    ) {
        return {
            ok: false,
            opportunities: [],
            error: "Invalid AI response."
        };
    }


    if (
        !Array.isArray(
            response.opportunities
        )
    ) {
        return {
            ok: false,
            opportunities: [],
            error:
                "AI response contains no opportunities."
        };
    }


    const opportunities =
        response.opportunities
            .map(
                (item, index) =>
                    bbNormalizeOpportunity(
                        item,
                        index
                    )
            )
            .filter(Boolean);


    // Highest-fit opportunities first.
    opportunities.sort(
        (a, b) =>
            b.fitScore -
            a.fitScore
    );


    bbSaveAnalysis(
        profile,
        opportunities
    );


    return {

        ok: true,

        opportunities,

        input: {
            ...profile
        },

        analyzedAt:
            new Date().toISOString()

    };
}


// ============================================================
// CREATE OPPORTUNITY CARD
// ============================================================

function bbCreateOpportunityCard(
    opportunity,
    index
) {

    const card =
        document.createElement("div");


    card.className =
        "business-card";


    const saved =
        bbIsSaved(
            opportunity.id
        );


    const reasons =
        opportunity.whyItFits
            .slice(0, 3)
            .map(
                reason =>
                    `<li>${bbEscape(reason)}</li>`
            )
            .join("");


    const steps =
        opportunity.suggestedNextSteps
            .slice(0, 3)
            .map(
                step =>
                    `<li>${bbEscape(step)}</li>`
            )
            .join("");


    card.innerHTML = `

        <p class="eyebrow">
            MATCH #${index + 1}
        </p>

        <h3>
            ${bbEscape(
                opportunity.title
            )}
        </h3>

        <p>
            ${bbEscape(
                opportunity.summary
            )}
        </p>


        <div
            style="
                display:flex;
                flex-wrap:wrap;
                gap:8px;
                margin:12px 0;
            "
        >

            <span class="coming-soon">
                🎯 ${opportunity.fitScore}/100 fit
            </span>

            <span class="coming-soon">
                💰 ${bbEscape(
                    opportunity.estimatedStartupCost
                )}
            </span>

            <span class="coming-soon">
                ⏰ ${bbEscape(
                    opportunity.estimatedTimeRequirement
                )}
            </span>

        </div>


        ${
            reasons
                ? `
                    <h4>
                        Why it fits you
                    </h4>

                    <ul>
                        ${reasons}
                    </ul>
                `
                : ""
        }


        ${
            steps
                ? `
                    <h4>
                        Recommended first steps
                    </h4>

                    <ol>
                        ${steps}
                    </ol>
                `
                : ""
        }


        <div
            style="
                display:flex;
                flex-wrap:wrap;
                gap:8px;
                margin-top:15px;
            "
        >

            <button
                class="primary-button"
                data-bb-explore="${bbEscapeAttr(
                    opportunity.id
                )}"
            >
                Explore
            </button>


            <button
                class="secondary-button"
                data-bb-save="${bbEscapeAttr(
                    opportunity.id
                )}"
            >
                ${
                    saved
                        ? "★ Saved"
                        : "☆ Save"
                }
            </button>

        </div>
    `;


    return card;
}


// ============================================================
// ESCAPE HTML
// ============================================================

function bbEscape(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


function bbEscapeAttr(value) {

    return bbEscape(value);
}


// ============================================================
// FIND OPPORTUNITY
// ============================================================

function bbFindOpportunity(id) {

    const analysis =
        window.bbCurrentAnalysis;


    if (
        analysis &&
        Array.isArray(
            analysis.opportunities
        )
    ) {

        const found =
            analysis.opportunities.find(
                item => item.id === id
            );

        if (found) return found;
    }


    return bbGetSavedOpportunity(id);
}


// ============================================================
// OPPORTUNITY DETAILS
// ============================================================

function bbShowOpportunity(
    opportunity
) {

    if (!opportunity) return;


    const old =
        document.getElementById(
            "bbOpportunityModal"
        );


    if (old) old.remove();


    const modal =
        document.createElement("div");


    modal.id =
        "bbOpportunityModal";


    modal.className =
        "auth-modal";


    const reasons =
        opportunity.whyItFits
            .map(
                item =>
                    `<li>${bbEscape(item)}</li>`
            )
            .join("");


    const risks =
        opportunity.risks
            .map(
                item =>
                    `<li>${bbEscape(item)}</li>`
            )
            .join("");


    const gaps =
        opportunity.skillGaps
            .map(
                item =>
                    `<li>${bbEscape(item)}</li>`
            )
            .join("");


    modal.innerHTML = `

        <div
            class="auth-box"
            style="
                max-width:720px;
                max-height:85vh;
                overflow-y:auto;
            "
        >

            <button
                class="auth-close"
                id="bbCloseOpportunity"
            >
                ✕
            </button>


            <p class="eyebrow">
                BUSINESS OPPORTUNITY
            </p>


            <h2>
                ${bbEscape(
                    opportunity.title
                )}
            </h2>


            <p>
                ${bbEscape(
                    opportunity.summary
                )}
            </p>


            <hr>


            <h3>
                🎯 Personal Fit
            </h3>

            <p>
                <strong>
                    ${opportunity.fitScore}/100
                </strong>
            </p>


            <h3>
                💰 Startup Cost
            </h3>

            <p>
                ${bbEscape(
                    opportunity.estimatedStartupCost
                )}
            </p>


            <h3>
                ⏰ Time Required
            </h3>

            <p>
                ${bbEscape(
                    opportunity.estimatedTimeRequirement
                )}
            </p>


            <h3>
                👥 Target Customer
            </h3>

            <p>
                ${bbEscape(
                    opportunity.targetCustomer
                )}
            </p>


            <h3>
                💵 Revenue Model
            </h3>

            <p>
                ${bbEscape(
                    opportunity.revenueModel
                )}
            </p>


            ${
                reasons
                    ? `
                        <h3>
                            🧠 Why It Fits
                        </h3>

                        <ul>
                            ${reasons}
                        </ul>
                    `
                    : ""
            }


            ${
                gaps
                    ? `
                        <h3>
                            📚 Skill Gaps
                        </h3>

                        <ul>
                            ${gaps}
                        </ul>
                    `
                    : ""
            }


            ${
                risks
                    ? `
                        <h3>
                            ⚠️ Risks
                        </h3>

                        <ul>
                            ${risks}
                        </ul>
                    `
                    : ""
            }


            <h3>
                🚀 First Customer Strategy
            </h3>

            <p>
                ${bbEscape(
                    opportunity.firstCustomerStrategy ||
                    "Not available yet."
                )}
            </p>


            <h3>
                📈 Growth Potential
            </h3>

            <p>
                ${bbEscape(
                    opportunity.growthPotential ||
                    "Not available yet."
                )}
            </p>


            <div
                style="
                    display:flex;
                    flex-wrap:wrap;
                    gap:10px;
                    margin-top:20px;
                "
            >

                <button
                    class="primary-button"
                    id="bbStartBusiness"
                >
                    🚀 Start Building
                </button>


                <button
                    class="secondary-button"
                    id="bbSaveFromModal"
                >
                    ${
                        bbIsSaved(
                            opportunity.id
                        )
                            ? "★ Saved"
                            : "☆ Save"
                    }
                </button>

            </div>

        </div>
    `;


    document.body.appendChild(
        modal
    );


    document
        .getElementById(
            "bbCloseOpportunity"
        )
        .onclick =
            () => modal.remove();


    document
        .getElementById(
            "bbSaveFromModal"
        )
        .onclick = () => {

            bbSaveOpportunity(
                opportunity
            );

            modal.remove();

            bbShowOpportunity(
                opportunity
            );
        };


    document
        .getElementById(
            "bbStartBusiness"
        )
        .onclick = () => {

            bbStartBusiness(
                opportunity
            );

            modal.remove();
        };
}


// ============================================================
// START BUILDING A BUSINESS
// ============================================================

function bbStartBusiness(
    opportunity
) {

    if (!opportunity) return;


    const existing =
        bbData.businesses.find(
            business =>
                business.opportunityId ===
                opportunity.id
        );


    if (existing) {

        bbOpenWorkspace(
            existing.id
        );

        return;
    }


    const launchPlan =
        opportunity.launchPlan.length
            ? opportunity.launchPlan
            : opportunity.suggestedNextSteps;


    const business = {

        id:
            bbId("business"),

        opportunityId:
            opportunity.id,

        name:
            opportunity.title,

        description:
            opportunity.summary,

        status:
            "Planning",

        progress:
            0,

        completedSteps: [],

        launchPlan: [
            ...launchPlan
        ],

        notes:
            "",

        createdAt:
            new Date().toISOString()

    };


    bbData.businesses.push(
        business
    );


    bbSaveData();


    bbOpenWorkspace(
        business.id
    );
}


// ============================================================
// OPEN BUSINESS WORKSPACE
// ============================================================

function bbOpenWorkspace(
    businessId
) {

    const business =
        bbData.businesses.find(
            item =>
                item.id === businessId
        );


    if (!business) return;


    const page =
        document.getElementById(
            "page-businesses"
        );


    if (!page) {

        console.warn(
            "Businesses page not found."
        );

        return;
    }


    const completed =
        business.completedSteps.length;


    const total =
        business.launchPlan.length;


    const progress =
        total > 0
            ? Math.round(
                completed /
                total *
                100
            )
            : 0;


    business.progress =
        progress;


    business.status =
        progress >= 100
            ? "Launched"
            : progress > 0
                ? "Building"
                : "Planning";


    bbSaveData();


    const steps =
        business.launchPlan
            .map(
                (step, index) => {

                    const checked =
                        business.completedSteps
                            .includes(index);


                    return `

                        <div
                            class="business-card"
                        >

                            <label
                                style="
                                    display:flex;
                                    gap:12px;
                                    align-items:flex-start;
                                    cursor:pointer;
                                "
                            >

                                <input
                                    type="checkbox"
                                    ${
                                        checked
                                            ? "checked"
                                            : ""
                                    }
                                    data-bb-step="
                                        ${index}
                                    "
                                >

                                <span>

                                    <strong>
                                        Day ${index + 1}
                                    </strong>

                                    <br>

                                    ${bbEscape(step)}

                                </span>

                            </label>

                        </div>
                    `;
                }
            )
            .join("");


    page.innerHTML = `

        <div class="page-header">

            <p class="eyebrow">
                BUSINESS WORKSPACE
            </p>

            <h2>
                ${bbEscape(
                    business.name
                )}
            </h2>

            <p>
                ${bbEscape(
                    business.description
                )}
            </p>

        </div>


        <div class="form-card">

            <h3>
                📊 Progress
            </h3>

            <p>
                ${business.progress}%
                · ${bbEscape(
                    business.status
                )}
            </p>


            <div
                style="
                    height:10px;
                    width:100%;
                    background:#ddd;
                    border-radius:20px;
                    overflow:hidden;
                    margin-bottom:25px;
                "
            >

                <div
                    style="
                        width:${business.progress}%;
                        height:100%;
                        background:currentColor;
                    "
                ></div>

            </div>


            <h3>
                🚀 Launch Plan
            </h3>

            ${
                steps ||
                "<p>No launch steps available yet.</p>"
            }


            <h3
                style="margin-top:25px;"
            >
                📝 Notes
            </h3>

            <textarea
                id="bbBusinessNotes"
                rows="5"
                style="width:100%;"
                placeholder="Write ideas, customer research, pricing, experiments..."
            >${bbEscape(
                business.notes
            )}</textarea>


            <button
                class="primary-button"
                id="bbSaveBusinessNotes"
                style="margin-top:10px;"
            >
                Save Notes
            </button>

        </div>

    `;


    page
        .querySelectorAll(
            "[data-bb-step]"
        )
        .forEach(
            checkbox => {

                checkbox.addEventListener(
                    "change",
                    () => {

                        const index =
                            Number(
                                checkbox
                                    .dataset
                                    .bbStep
                            );


                        if (
                            checkbox.checked
                    ) {

                            if (
                                !business
                                    .completedSteps
                                    .includes(index)
                            ) {

                                business
                                    .completedSteps
                                    .push(
                                        index
                                    );
                            }

                        } else {

                            business
                                .completedSteps =
                                    business
                                        .completedSteps
                                        .filter(
                                            item =>
                                                item !==
                                                index
                                        );
                        }


                        bbSaveData();


                        bbOpenWorkspace(
                            business.id
                        );

                    }
                );

            }
        );


    document
        .getElementById(
            "bbSaveBusinessNotes"
        )
        .onclick = () => {

            business.notes =
                document
                    .getElementById(
                        "bbBusinessNotes"
                    )
                    .value;


            bbSaveData();

            alert(
                "Notes saved."
            );
        };
}


// ============================================================
// PART 3B COMPLETE
// ============================================================

console.log(
    "Business Builder Part 3B loaded."
);
// ============================================================
// BUSINESS BUILDER — PART 3C
// AI CONNECTION + ANALYSIS + FINAL INITIALIZATION
// ============================================================


// ============================================================
// SUPABASE EDGE FUNCTION URL
// ============================================================
//
// IMPORTANT:
// Replace ONLY the URL below with your actual Supabase
// Edge Function URL if your project uses a different one.
//
// Example:
// https://YOUR-PROJECT.supabase.co/functions/v1/analyze-business
//

const BB_AI_FUNCTION_URL =
    "https://yqhsnktcfnwrjhrokmht.supabase.co/functions/v1/analyze-business";


// ============================================================
// AI REQUEST
// ============================================================

async function bbRunAIAnalysis() {

    const profile =
        bbGetUserProfile();

    const context =
        bbBuildAIContext(profile);


    // Find a loading element if your existing UI has one.
    const loading =
        document.getElementById(
            "loading"
        );


    if (loading) {
        loading.style.display =
            "block";
    }


    try {

        const {
    data: {
        session
    }
} = await supabaseClient.auth.getSession();


if (!session?.access_token) {

    throw new Error(
        "You must be logged in to use Business Builder AI."
    );

}


const response =
    await fetch(
        BB_AI_FUNCTION_URL,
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

            body: JSON.stringify(
                {
                    startingBudget:
                        profile.startingBudget,

                    skills:
                        profile.skills,

                    interests:
                        profile.interests,

                    availableTimePerDay:
                        profile.availableTimePerDay,

                    preferredBusinessType:
                        profile.preferredBusinessType,

                    experienceLevel:
                        profile.experienceLevel,

                    goal:
                        profile.goal,

                    aiContext:
                        context
                }
            )
        }
    );

        const raw =
            await response.text();


        let data;


        try {

            data =
                JSON.parse(raw);

        } catch {

            throw new Error(
                "The AI server returned invalid JSON."
            );
        }


        if (!response.ok) {

            throw new Error(
                data?.error?.message ||
                "AI analysis failed."
            );
        }


        const result =
            bbNormalizeAnalysis(
                data,
                profile
            );


        if (!result.ok) {

            throw new Error(
                result.error
            );
        }


        window.bbCurrentAnalysis =
            result;


        bbDisplayAnalysis(
            result
        );


        return result;

    } catch (error) {

        console.error(
            "Business Builder AI error:",
            error
        );


        bbShowAIError(
            error?.message ||
            "Something went wrong while analyzing your profile."
        );


        return null;

    } finally {

        if (loading) {

            loading.style.display =
                "none";
        }
    }
}


// ============================================================
// DISPLAY AI RESULTS
// ============================================================

function bbDisplayAnalysis(
    result
) {

    const opportunities =
        result.opportunities || [];


    const containers = [

        document.getElementById(
            "opportunities"
        ),

        document.getElementById(
            "opportunityResults"
        ),

        document.getElementById(
            "results"
        )

    ];


    const container =
        containers.find(Boolean);


    if (!container) {

        console.warn(
            "Could not find an opportunity results container."
        );

        return;
    }


    container.innerHTML = "";


    if (!opportunities.length) {

        container.innerHTML = `

            <div class="business-card">

                <h3>
                    No opportunities returned yet
                </h3>

                <p>
                    The AI didn't return usable
                    opportunities. Try changing
                    your profile details and
                    analyzing again.
                </p>

            </div>

        `;

        return;
    }


    opportunities.forEach(
        (opportunity, index) => {

            const card =
                bbCreateOpportunityCard(
                    opportunity,
                    index
                );


            container.appendChild(
                card
            );
        }
    );


    bbConnectOpportunityButtons(
        container
    );
}


// ============================================================
// CONNECT OPPORTUNITY BUTTONS
// ============================================================

function bbConnectOpportunityButtons(
    container
) {

    container
        .querySelectorAll(
            "[data-bb-save]"
        )
        .forEach(
            button => {

                button.onclick = () => {

                    const id =
                        button.dataset
                            .bbSave;


                    const opportunity =
                        bbFindOpportunity(
                            id
                        );


                    if (!opportunity)
                        return;


                    const saved =
                        bbSaveOpportunity(
                            opportunity
                        );


                    button.textContent =
                        saved
                            ? "★ Saved"
                            : "☆ Save";
                };
            }
        );


    container
        .querySelectorAll(
            "[data-bb-explore]"
        )
        .forEach(
            button => {

                button.onclick = () => {

                    const id =
                        button.dataset
                            .bbExplore;


                    const opportunity =
                        bbFindOpportunity(
                            id
                        );


                    bbShowOpportunity(
                        opportunity
                    );
                };
            }
        );
}


// ============================================================
// AI ERROR
// ============================================================

function bbShowAIError(
    message
) {

    const containers = [

        document.getElementById(
            "opportunities"
        ),

        document.getElementById(
            "opportunityResults"
        ),

        document.getElementById(
            "results"
        )

    ];


    const container =
        containers.find(Boolean);


    if (!container)
        return;


    container.innerHTML = `

        <div class="business-card">

            <h3>
                ⚠️ AI analysis couldn't run
            </h3>

            <p>
                ${bbEscape(message)}
            </p>

            <p>
                Check that your Supabase
                Edge Function is deployed
                and its AI provider secret
                is configured.
            </p>

            <button
                class="primary-button"
                id="bbRetryAI"
            >
                Try Again
            </button>

        </div>

    `;


    const retry =
        document.getElementById(
            "bbRetryAI"
        );


    if (retry) {

        retry.onclick =
            bbRunAIAnalysis;
    }
}


// ============================================================
// ANALYZE BUTTON DETECTION
// ============================================================

function bbConnectAnalyzeButtons() {

    const possibleButtons = [

        "#analyzeBtn",
        "#analyzeBusiness",
        "#analyze-button",
        "[data-action='analyze']",
        "[data-bb-analyze]"

    ];


    possibleButtons.forEach(
        selector => {

            document
                .querySelectorAll(
                    selector
                )
                .forEach(
                    button => {

                        button.onclick =
                            bbRunAIAnalysis;

                    }
                );
        }
    );
}


// ============================================================
// SAVED OPPORTUNITIES
// ============================================================

function bbRenderSavedOpportunities() {

    const container =
        document.getElementById(
            "savedOpportunities"
        );


    if (!container)
        return;


    container.innerHTML = "";


    if (
        !bbData.savedOpportunities.length
    ) {

        container.innerHTML = `

            <div class="business-card">

                <h3>
                    No saved opportunities
                </h3>

                <p>
                    Save promising ideas from
                    your AI analysis and they'll
                    appear here.
                </p>

            </div>

        `;

        return;
    }


    bbData.savedOpportunities
        .forEach(
            (opportunity, index) => {

                const card =
                    bbCreateOpportunityCard(
                        opportunity,
                        index
                    );


                container.appendChild(
                    card
                );
            }
        );


    bbConnectOpportunityButtons(
        container
    );
}


// ============================================================
// BUSINESS LIST
// ============================================================

function bbRenderBusinesses() {

    const container =
        document.getElementById(
            "businessList"
        );


    if (!container)
        return;


    container.innerHTML = "";


    if (!bbData.businesses.length) {

        container.innerHTML = `

            <div class="business-card">

                <h3>
                    Your business workspace
                </h3>

                <p>
                    Choose an opportunity and
                    click "Start Building" to
                    create your first workspace.
                </p>

            </div>

        `;

        return;
    }


    bbData.businesses.forEach(
        business => {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "business-card";


            card.innerHTML = `

                <p class="eyebrow">
                    ${bbEscape(
                        business.status
                    )}
                </p>

                <h3>
                    ${bbEscape(
                        business.name
                    )}
                </h3>

                <p>
                    ${bbEscape(
                        business.description
                    )}
                </p>

                <p>
                    Progress:
                    <strong>
                        ${business.progress}%
                    </strong>
                </p>

                <button
                    class="primary-button"
                    data-bb-workspace="
                        ${bbEscapeAttr(
                            business.id
                        )}
                >
                    Open Workspace
                </button>

            `;


            container.appendChild(
                card
            );
        }
    );


    container
        .querySelectorAll(
            "[data-bb-workspace]"
        )
        .forEach(
            button => {

                button.onclick = () => {

                    bbOpenWorkspace(
                        button.dataset
                            .bbWorkspace
                    );
                };
            }
        );
}


// ============================================================
// AI ASSISTANT
// ============================================================

async function bbAskAssistant(
    question
) {

    question =
        bbText(question);


    if (!question)
        return null;


    const profile =
        bbGetUserProfile();

        console.log(
    "BB AI PROFILE:",
    profile
);


    const currentAnalysis =
        window.bbCurrentAnalysis ||
        null;


    /*
     * The assistant receives:
     *
     * 1. User profile
     * 2. Their current opportunities
     * 3. Their question
     *
     * This allows the backend AI to reason about
     * THIS USER instead of returning generic advice.
     */


    const payload = {

    type:
        "assistant",

    question,

    startingBudget:
        Number(profile?.startingBudget) || 0,

    

    skills:
    Array.isArray(profile?.skills) &&
    profile.skills.length > 0
        ? profile.skills
        : ["General"],

interests:
    Array.isArray(profile?.interests) &&
    profile.interests.length > 0
        ? profile.interests
        : ["Business"],



    availableTimePerDay:
        Number(profile?.availableTimePerDay) || 1,

    preferredBusinessType:
        profile?.preferredBusinessType ||
        "general",

    experienceLevel:
        profile?.experienceLevel ||
        "beginner",

    goal:
        profile?.goal ||
        "explore",

    aiContext:
        question,

    currentAnalysis,

    businesses:
        bbData.businesses,

    savedOpportunities:
        bbData.savedOpportunities

};


    try {

        const response =
            await fetch(
                BB_AI_FUNCTION_URL,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data?.error?.message ||
                "Assistant request failed."
            );
        }


        const answer =
            data.answer ||
            data.message ||
            data.response ||
            (
                data.opportunities
                    ? "I analyzed your profile and generated updated opportunities."
                    : "The AI returned no answer."
            );


        bbData.assistantMessages.push({

            id:
                bbId("message"),

            question,

            answer,

            createdAt:
                new Date().toISOString()

        });


        bbData.assistantMessages =
            bbData.assistantMessages.slice(
                -50
            );


        bbSaveData();


        return answer;

    } catch (error) {

        console.error(
            "Assistant error:",
            error
        );

        console.error(
            "Assistant error message:",
            error?.message
        );

        return null;
    }
}


// ============================================================
// ASSISTANT UI CONNECTION
// ============================================================

function bbConnectAssistant() {

    const input =
        document.getElementById(
            "assistantInput"
        );


    const button =
        document.getElementById(
            "assistantSend"
        );


    const messages =
        document.getElementById(
            "assistantMessages"
        );


    if (
        !input ||
        !button ||
        !messages
    ) {
        return;
    }


    async function send() {

        const question =
            input.value.trim();


        if (!question)
            return;


        messages.innerHTML += `

            <div class="business-card">

                <strong>
                    You
                </strong>

                <p>
                    ${bbEscape(question)}
                </p>

            </div>

        `;


        input.value = "";


        messages.innerHTML += `

            <div
                class="business-card"
                id="bbAssistantLoading"
            >

                <strong>
                    Business Builder AI
                </strong>

                <p>
                    Thinking about your
                    specific situation...
                </p>

            </div>

        `;


        const answer =
            await bbAskAssistant(
                question
            );


        const loading =
            document.getElementById(
                "bbAssistantLoading"
            );


        if (loading)
            loading.remove();


        messages.innerHTML += `

            <div class="business-card">

                <strong>
                    Business Builder AI
                </strong>

                <p>
                    ${
                        answer
                            ? bbEscape(answer)
                            : "I couldn't reach the AI right now."
                    }
                </p>

            </div>

        `;


        messages.scrollTop =
            messages.scrollHeight;
    }


    button.onclick =
        send;


    input.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                send();
            }
        }
    );
}


// ============================================================
// FINAL INITIALIZATION
// ============================================================

function bbInitialize() {

    bbLoadData();

    bbConnectAnalyzeButtons();

    bbConnectAssistant();

    bbRenderSavedOpportunities();

    bbRenderBusinesses();


    console.log(
        "Business Builder AI system initialized."
    );
}


if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        bbInitialize
    );

} else {

    bbInitialize();
}


// ============================================================
// PART 3C COMPLETE
// ============================================================

console.log(
    "Business Builder Part 3C loaded successfully."
);

/* ============================================================
   BUSINESS BUILDER — UI + UX UPGRADE
   PASTE THIS AT THE VERY BOTTOM OF script.js
   ============================================================ */

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const esc = (v) =>
    typeof bbEscape === "function"
      ? bbEscape(v)
      : String(v ?? "").replace(/[&<>"']/g, c => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;"
        }[c]));

  const fmtMoney = (v) => {
    const n = Number(v) || 0;

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(n);
  };

  const toast = (message, type = "info") => {
    let host = $("#bbToastHost");

    if (!host) {
      host = document.createElement("div");
      host.id = "bbToastHost";
      host.className = "bb-toast-host";
      document.body.appendChild(host);
    }

    const el = document.createElement("div");

    el.className = `bb-toast bb-toast-${type}`;

    el.innerHTML = `
      <span class="bb-toast-dot"></span>
      <span>${esc(message)}</span>
    `;

    host.appendChild(el);

    requestAnimationFrame(() => {
      el.classList.add("is-visible");
    });

    setTimeout(() => {
      el.classList.remove("is-visible");

      setTimeout(() => {
        el.remove();
      }, 250);
    }, 3200);
  };


  /* ==========================================================
     SHELL
  ========================================================== */

  function injectShellEnhancements() {

    const topbar = $(".topbar");

    if (topbar && !$("#bbTopStatus")) {

      const status = document.createElement("div");

      status.id = "bbTopStatus";
      status.className = "bb-top-status";

      status.innerHTML = `
        <span class="bb-status-dot"></span>
        <span>AI workspace</span>
      `;

      topbar.insertBefore(
        status,
        topbar.querySelector(".top-actions")
      );
    }


    $$(".nav-item").forEach((item, i) => {

      item.style.setProperty(
        "--nav-index",
        i
      );

      item.addEventListener("click", () => {
        item.classList.add("nav-pop");
      });

    });


    const discover = $("#page-discover");

    if (discover) {

      const formCard =
        $(".form-card", discover);

      if (
        formCard &&
        !$(".bb-form-progress", discover)
      ) {

        const progress =
          document.createElement("div");

        progress.className =
          "bb-form-progress";

        progress.innerHTML = `
          <div>
            <span>Business profile</span>
            <strong id="bbFormProgressText">0%</strong>
          </div>

          <div class="bb-progress-track">
            <span id="bbFormProgressBar"></span>
          </div>
        `;

        formCard.insertBefore(
          progress,
          formCard.firstChild
        );
      }


      $$("#page-discover input, #page-discover select")
        .forEach(el => {

          el.addEventListener(
            "input",
            updateFormProgress
          );

          el.addEventListener(
            "change",
            updateFormProgress
          );

        });

      updateFormProgress();
    }
  }


  function updateFormProgress() {

    const ids = [
      "budget",
      "skills",
      "interests",
      "time",
      "type",
      "experience",
      "goal"
    ];

    let filled = 0;

    ids.forEach(id => {

      const el = $("#" + id);

      if (
        el &&
        String(el.value).trim()
      ) {
        filled++;
      }

    });


    const pct =
      Math.round(
        filled / ids.length * 100
      );


    const text =
      $("#bbFormProgressText");

    const bar =
      $("#bbFormProgressBar");


    if (text) {
      text.textContent =
        `${pct}%`;
    }

    if (bar) {
      bar.style.width =
        `${pct}%`;
    }
  }


  /* ==========================================================
     LOADING
  ========================================================== */

  function showLoadingOverlay(
    title = "Building your analysis",
    subtitle = "Our AI is evaluating your profile…"
  ) {

    let overlay =
      $("#bbLoadingOverlay");

    if (!overlay) {

      overlay =
        document.createElement("div");

      overlay.id =
        "bbLoadingOverlay";

      overlay.className =
        "bb-loading-overlay";

      overlay.innerHTML = `

        <div class="bb-loader-card">

          <div class="bb-loader-orb">
            <span></span>
          </div>

          <div class="bb-loader-copy">

            <strong id="bbLoaderTitle"></strong>

            <span id="bbLoaderSubtitle"></span>

          </div>

          <div class="bb-loader-bar">
            <span></span>
          </div>

        </div>

      `;

      document.body.appendChild(
        overlay
      );
    }


    $("#bbLoaderTitle").textContent =
      title;

    $("#bbLoaderSubtitle").textContent =
      subtitle;

    overlay.classList.add(
      "is-visible"
    );
  }


  function hideLoadingOverlay() {

    const overlay =
      $("#bbLoadingOverlay");

    if (overlay) {
      overlay.classList.remove(
        "is-visible"
      );
    }
  }


  /* ==========================================================
     ASSISTANT
  ========================================================== */

  function replaceAssistantPage() {

    const page =
      $("#page-assistant");

    if (!page) return;


    page.innerHTML = `

      <div class="page-header bb-reveal">

        <p class="eyebrow">
          AI CO-FOUNDER
        </p>

        <h2>
          Build smarter with your AI.
        </h2>

        <p>
          Ask about your business, opportunities,
          customers, pricing, marketing or your next move.
        </p>

      </div>


      <div class="bb-assistant-layout">

        <aside class="bb-ai-side bb-card bb-reveal">

          <div class="bb-ai-avatar">
            ✦
          </div>

          <h3>
            Business Builder AI
          </h3>

          <p>
            Your context-aware co-founder.
            It can use your profile, opportunities
            and businesses.
          </p>

          <div class="bb-ai-status">
            <span></span>
            Ready
          </div>


          <div class="bb-suggestion-list">

            <button
              data-ai-suggestion="What should I do first to validate my best business idea?"
            >
              Validate my idea
            </button>

            <button
              data-ai-suggestion="How can I get my first 10 customers?"
            >
              Get first customers
            </button>

            <button
              data-ai-suggestion="What should I focus on this week?"
            >
              Plan my week
            </button>

          </div>

        </aside>


        <section class="bb-chat bb-card bb-reveal">

          <div
            id="assistantMessages"
            class="bb-chat-messages"
          >

            <div class="bb-chat-message ai">

              <div class="bb-chat-avatar">
                ✦
              </div>

              <div>

                <span class="bb-chat-name">
                  Business Builder AI
                </span>

                <p>
                  Hey! I'm ready.
                  Tell me what you're building
                  or ask me what you should do next.
                </p>

              </div>

            </div>

          </div>


          <div class="bb-chat-composer">

            <textarea
              id="assistantInput"
              rows="1"
              placeholder="Ask your AI co-founder…"
            ></textarea>

            <button
              id="assistantSend"
              class="primary-button bb-send-button"
            >
              ↑
            </button>

          </div>


          <div class="bb-chat-hint">
            Enter to send · Shift + Enter for a new line
          </div>

        </section>

      </div>

    `;


    connectAssistantUpgrade();
  }


  async function assistantRequest(
    question
  ) {

    const profile =
      typeof bbGetUserProfile === "function"
        ? bbGetUserProfile()
        : {};


    const analysis =
      window.bbCurrentAnalysis ||
      null;


    const sessionResult =
      await supabaseClient.auth.getSession();

    const session =
      sessionResult?.data?.session;


    if (!session) {
      throw new Error(
        "Please log in to use your AI co-founder."
      );
    }


    const url =
      `${SUPABASE_URL}/functions/v1/analyze-business`;


    const response =
      await fetch(
        url,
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

          body: JSON.stringify({

            type:
              "assistant",

            question,

            profile,

            currentAnalysis:
              analysis,

            businesses:
              bbData.businesses,

            savedOpportunities:
              bbData.savedOpportunities

          })
        }
      );


    const data =
      await response
        .json()
        .catch(() => ({}));


    if (!response.ok) {

      throw new Error(
        data?.error?.message ||
        data?.error ||
        "AI request failed."
      );
    }


    return (
      data.answer ||
      data.message ||
      data.response ||
      "The AI returned no answer."
    );
  }


  function connectAssistantUpgrade() {

    const input =
      $("#assistantInput");

    const button =
      $("#assistantSend");

    const messages =
      $("#assistantMessages");


    if (
      !input ||
      !button ||
      !messages ||
      input.dataset.connected === "1"
    ) {
      return;
    }


    input.dataset.connected =
      "1";


    const addMessage =
      (role, text) => {

        const wrap =
          document.createElement("div");

        wrap.className =
          `bb-chat-message ${role}`;

        wrap.innerHTML = `

          <div class="bb-chat-avatar">
            ${role === "ai" ? "✦" : "You"}
          </div>

          <div>

            <span class="bb-chat-name">
              ${
                role === "ai"
                  ? "Business Builder AI"
                  : "You"
              }
            </span>

            <p>
              ${esc(text).replace(
                /\n/g,
                "<br>"
              )}
            </p>

          </div>

        `;

        messages.appendChild(
          wrap
        );

        messages.scrollTop =
          messages.scrollHeight;
      };


    const send = async () => {

      const question =
        input.value.trim();


      if (
        !question ||
        button.disabled
      ) {
        return;
      }


      input.value = "";

      input.style.height =
        "auto";


      addMessage(
        "user",
        question
      );


      button.disabled =
        true;


      const typing =
        document.createElement(
          "div"
        );

      typing.className =
        "bb-chat-message ai";

      typing.id =
        "bbTyping";

      typing.innerHTML = `

        <div class="bb-chat-avatar">
          ✦
        </div>

        <div>

          <span class="bb-chat-name">
            Business Builder AI
          </span>

          <p>

            <span class="bb-typing">
              <i></i>
              <i></i>
              <i></i>
            </span>

          </p>

        </div>

      `;

      messages.appendChild(
        typing
      );


      messages.scrollTop =
        messages.scrollHeight;


      try {

        const answer =
          await assistantRequest(
            question
          );


        typing.remove();


        addMessage(
          "ai",
          answer
        );


        bbData.assistantMessages.push({

          id:
            bbId("message"),

          question,

          answer,

          createdAt:
            new Date().toISOString()

        });


        bbData.assistantMessages =
          bbData.assistantMessages.slice(
            -50
          );


        bbSaveData();


      } catch (err) {

        typing.remove();

        addMessage(
          "ai",
          `I couldn't complete that request. ${err.message}`
        );

      } finally {

        button.disabled =
          false;

        input.focus();
      }
    };


    button.onclick =
      send;


    input.onkeydown =
      e => {

        if (
          e.key === "Enter" &&
          !e.shiftKey
        ) {

          e.preventDefault();

          send();

        }

      };


    input.oninput =
      () => {

        input.style.height =
          "auto";

        input.style.height =
          Math.min(
            input.scrollHeight,
            140
          ) + "px";

      };


    $$("[data-ai-suggestion]")
      .forEach(btn => {

        btn.onclick = () => {

          input.value =
            btn.dataset.aiSuggestion;

          input.focus();

        };

      });
  }


  /* ==========================================================
     PROFILE
  ========================================================== */

  function replaceProfilePage() {

    const page =
      $("#page-profile");

    if (!page) return;


    let profile = {};

    try {

      profile =
        typeof bbGetUserProfile === "function"
          ? bbGetUserProfile()
          : {};

    } catch {}


    const user =
      currentSession?.user;


    page.innerHTML = `

      <div class="page-header bb-reveal">

        <p class="eyebrow">
          YOUR INFORMATION
        </p>

        <h2>
          Profile
        </h2>

        <p>
          This information powers your personalized
          opportunities and AI recommendations.
        </p>

      </div>


      <div class="bb-profile-grid">

        <section
          class="bb-card bb-profile-hero bb-reveal"
        >

          <div class="bb-profile-avatar">
            ${
              esc(
                (user?.email || "U")
                  .charAt(0)
                  .toUpperCase()
              )
            }
          </div>

          <div>

            <span class="bb-plan-badge">
              FREE PLAN
            </span>

            <h3>
              ${esc(
                user?.email ||
                "Your account"
              )}
            </h3>

            <p>
              Business Builder member
            </p>

          </div>

          <button
            class="secondary-button bb-logout"
            id="bbLogoutBtn"
          >
            Log out
          </button>

        </section>


        <section class="bb-card bb-reveal">

          <div class="bb-section-title">
            <span>🎯</span>
            <h3>Your business profile</h3>
          </div>


          <div class="bb-profile-stats">

            <div>
              <span>Budget</span>
              <strong>
                ${fmtMoney(
                  profile.startingBudget
                )}
              </strong>
            </div>

            <div>
              <span>Time / day</span>
              <strong>
                ${esc(
                  profile.availableTimePerDay || 0
                )}h
              </strong>
            </div>

            <div>
              <span>Experience</span>
              <strong>
                ${esc(
                  profile.experienceLevel ||
                  "Beginner"
                )}
              </strong>
            </div>

            <div>
              <span>Goal</span>
              <strong>
                ${esc(
                  profile.goal ||
                  "Explore"
                )}
              </strong>
            </div>

          </div>


          <div class="bb-profile-row">
            <span>Skills</span>
            <strong>
              ${esc(
                (profile.skills || [])
                  .join(", ") ||
                "Not added"
              )}
            </strong>
          </div>


          <div class="bb-profile-row">
            <span>Interests</span>
            <strong>
              ${esc(
                (profile.interests || [])
                  .join(", ") ||
                "Not added"
              )}
            </strong>
          </div>

        </section>


        <section class="bb-card bb-reveal">

          <div class="bb-section-title">
            <span>📈</span>
            <h3>Your activity</h3>
          </div>


          <div class="bb-profile-stats">

            <div>
              <span>Businesses</span>
              <strong>
                ${bbData.businesses.length}
              </strong>
            </div>

            <div>
              <span>Saved ideas</span>
              <strong>
                ${bbData.savedOpportunities.length}
              </strong>
            </div>

            <div>
              <span>Analyses</span>
              <strong>
                ${bbData.analyses.length}
              </strong>
            </div>

            <div>
              <span>AI chats</span>
              <strong>
                ${bbData.assistantMessages.length}
              </strong>
            </div>

          </div>

        </section>

      </div>

    `;


    $("#bbLogoutBtn")?.addEventListener(
      "click",
      () => logout()
    );
  }


  /* ==========================================================
     SETTINGS
  ========================================================== */

  function replaceSettingsPage() {

    const page =
      $("#page-settings");

    if (!page) return;


    page.innerHTML = `

      <div class="page-header bb-reveal">

        <p class="eyebrow">
          PREFERENCES
        </p>

        <h2>
          Settings
        </h2>

        <p>
          Control how Business Builder behaves
          on this device.
        </p>

      </div>


      <div class="bb-settings-list">

        <section class="bb-card bb-setting-row">

          <div>
            <strong>
              Reduce motion
            </strong>

            <p>
              Use simpler transitions and animations.
            </p>
          </div>

          <label class="bb-switch">

            <input
              id="bbReduceMotion"
              type="checkbox"
            >

            <span></span>

          </label>

        </section>


        <section class="bb-card bb-setting-row">

          <div>
            <strong>
              Confirm business creation
            </strong>

            <p>
              Ask before creating a new business workspace.
            </p>
          </div>

          <label class="bb-switch">

            <input
              id="bbConfirmBuild"
              type="checkbox"
              checked
            >

            <span></span>

          </label>

        </section>


        <section class="bb-card bb-setting-row">

          <div>

            <strong>
              Clear local workspace data
            </strong>

            <p>
              Delete saved businesses, ideas, tasks
              and AI history from this browser.
            </p>

          </div>

          <button
            id="bbClearData"
            class="danger-button"
          >
            Clear data
          </button>

        </section>

      </div>

    `;


    const reduce =
      $("#bbReduceMotion");


    reduce.checked =
      localStorage.getItem(
        "bb_reduce_motion"
      ) === "1";


    reduce.onchange = () => {

      localStorage.setItem(
        "bb_reduce_motion",
        reduce.checked
          ? "1"
          : "0"
      );

      document.body.classList.toggle(
        "reduce-motion",
        reduce.checked
      );

    };


    $("#bbConfirmBuild").checked =
      localStorage.getItem(
        "bb_confirm_build"
      ) !== "0";


    $("#bbConfirmBuild").onchange =
      e =>
        localStorage.setItem(
          "bb_confirm_build",
          e.target.checked
            ? "1"
            : "0"
        );


    $("#bbClearData").onclick = () => {

      if (
        !confirm(
          "Clear all locally saved Business Builder data? This cannot be undone."
        )
      ) {
        return;
      }

      localStorage.removeItem(
        BB_STORAGE_KEY
      );

      location.reload();

    };
  }


  /* ==========================================================
     BUSINESS LIST
  ========================================================== */

  function renderBusinessesUpgrade() {

    const page =
      $("#page-businesses");

    if (!page) return;


    if (
      !bbData.businesses.length
    ) {

      page.innerHTML = `

        <div class="page-header bb-reveal">

          <p class="eyebrow">
            YOUR WORKSPACE
          </p>

          <h2>
            My Businesses
          </h2>

          <p>
            Everything you build lives here.
          </p>

        </div>


        <div class="bb-empty bb-card bb-reveal">

          <div class="bb-empty-icon">
            🏢
          </div>

          <h3>
            Your first business starts here.
          </h3>

          <p>
            Discover an opportunity, explore the
            details, then build it into a real workspace.
          </p>

          <button
            class="primary-button"
            onclick="showPage('discover')"
          >
            Discover opportunities
            <span>→</span>
          </button>

        </div>

      `;

      return;
    }


    page.innerHTML = `

      <div class="page-header bb-reveal">

        <p class="eyebrow">
          YOUR WORKSPACE
        </p>

        <h2>
          My Businesses
        </h2>

        <p>
          ${bbData.businesses.length}
          business${bbData.businesses.length === 1 ? "" : "es"}
          in progress.
        </p>

      </div>


      <div class="bb-business-grid">

        ${
          bbData.businesses
            .map(b => `

              <article
                class="bb-business-card bb-reveal"
              >

                <div class="bb-business-top">

                  <div class="bb-business-icon">
                    🚀
                  </div>

                  <span class="bb-status-pill">
                    ${esc(b.status)}
                  </span>

                </div>


                <h3>
                  ${esc(b.name)}
                </h3>

                <p>
                  ${esc(b.description)}
                </p>


                <div class="bb-progress-meta">

                  <span>
                    Progress
                  </span>

                  <strong>
                    ${Number(b.progress || 0)}%
                  </strong>

                </div>


                <div class="bb-progress-track">

                  <span
                    style="
                      width:${Math.min(
                        100,
                        Number(
                          b.progress || 0
                        )
                      )}%
                    "
                  ></span>

                </div>


                <button
                  class="primary-button"
                  data-open-business="${esc(b.id)}"
                >
                  Open workspace
                  <span>→</span>
                </button>

              </article>

            `)
            .join("")
        }

      </div>

    `;


    $$(
      "[data-open-business]",
      page
    ).forEach(button => {

      button.onclick =
        () =>
          bbOpenWorkspace(
            button.dataset.openBusiness
          );

    });
  }


  /* ==========================================================
     WORKSPACE
  ========================================================== */

  function openWorkspaceUpgrade(
    businessId
  ) {

    const business =
      bbData.businesses.find(
        b => b.id === businessId
      );


    const page =
      $("#page-businesses");


    if (
      !business ||
      !page
    ) {
      return;
    }


    const steps =
      Array.isArray(
        business.launchPlan
      )
        ? business.launchPlan
        : [];


    const completed =
      Array.isArray(
        business.completedSteps
      )
        ? business.completedSteps
        : [];


    const progress =
      steps.length
        ? Math.round(
            completed.length /
            steps.length *
            100
          )
        : 0;


    business.progress =
      progress;


    business.status =
      progress >= 100
        ? "Launched"
        : progress > 0
          ? "Building"
          : "Planning";


    bbSaveData();


    page.innerHTML = `

      <div class="bb-workspace-toolbar">

        <button
          class="secondary-button"
          id="bbBackBusinesses"
        >
          ← All businesses
        </button>

        <button
          class="ghost-button"
          id="bbWorkspaceAI"
        >
          Ask AI about this
        </button>


      </div>


      <div class="bb-workspace-hero bb-reveal">

        <div>

          <p class="eyebrow">
            BUSINESS WORKSPACE
          </p>

          <h2>
            ${esc(business.name)}
          </h2>

          <p>
            ${esc(business.description)}
          </p>

        </div>


        <div
          class="bb-progress-ring"
          style="--progress:${progress * 3.6}deg"
        >

          <div>

            <strong>
              ${progress}%
            </strong>

            <span>
              complete
            </span>

          </div>

        </div>

      </div>


      <div class="bb-workspace-grid">

        <section class="bb-card bb-reveal">

          <div class="bb-section-title">

            <span>
              🚀
            </span>

            <h3>
              Launch plan
            </h3>

            <span class="bb-section-count">
              ${completed.length}/${steps.length}
            </span>

          </div>


          <div class="bb-task-list">

            ${
              steps
                .map(
                  (step, i) => `

                    <label
                      class="
                        bb-task
                        ${
                          completed.includes(i)
                            ? "done"
                            : ""
                        }
                      "
                    >

                      <input
                        type="checkbox"
                        data-work-step="${i}"
                        ${
                          completed.includes(i)
                            ? "checked"
                            : ""
                        }
                      >

                      <span class="bb-task-check">
                        ${
                          completed.includes(i)
                            ? "✓"
                            : i + 1
                        }
                      </span>

                      <span>
                        ${esc(step)}
                      </span>

                    </label>

                  `
                )
                .join("")
            }

          </div>

        </section>


        <section class="bb-card bb-reveal">

          <div class="bb-section-title">

            <span>
              📝
            </span>

            <h3>
              Business notes
            </h3>

          </div>


          <textarea
            id="bbBusinessNotes"
            class="bb-notes"
            placeholder="Customer research, ideas, pricing, experiments…"
          >${esc(
            business.notes || ""
          )}</textarea>


          <button
            class="primary-button"
            id="bbSaveBusinessNotes"
          >
            Save notes
          </button>

        </section>


        <section class="bb-card bb-reveal">

          <div class="bb-section-title">

            <span>
              ⚡
            </span>

            <h3>
              Next move
            </h3>

          </div>


          <div class="bb-next-move">

            <div>
              🎯
            </div>

            <div>

              <strong>
                ${
                  progress >= 100
                    ? "Your business is launched."
                    : "Complete the next launch step."
                }
              </strong>

              <p>
                ${
                  progress >= 100
                    ? "Use the AI co-founder to plan your next growth experiment."
                    : steps[completed.length]
                      ? esc(
                          steps[
                            completed.length
                          ]
                        )
                      : "Define your first customer and validate the idea."
                }
              </p>

            </div>

          </div>

        </section>

        <section class="bb-card bb-reveal bb-problem-solver">

          <div class="bb-section-title">

            <span>🤖</span>

            <h3>
              AI Problem Solver
            </h3>

          </div>

          <p class="bb-problem-description">
            Stuck on something? Tell Business Builder what
            you're trying to do and AI will help you figure
            out your next move.
          </p>

          <textarea
            id="bbProblemInput"
            class="bb-problem-input"
            rows="4"
            placeholder="Example: I want to build a website for my business but I don't know how to code..."
          ></textarea>

          <div class="bb-problem-footer">

            <span class="bb-problem-cost">
              🤖 Uses Business Builder AI
            </span>

            <button
              class="primary-button"
              id="bbSolveProblem"
            >
              Solve Problem →
            </button>

          </div>

          <div
            id="bbProblemResponse"
            class="bb-problem-response hidden"
          ></div>

        </section>

      </div>

    `;


    $("#bbBackBusinesses").onclick =
      () =>
        renderBusinessesUpgrade();


    $("#bbWorkspaceAI").onclick =
      () => {

        showPage(
          "assistant"
        );

        setTimeout(
          () => {

            const input =
              $("#assistantInput");

            if (input) {

              input.value =
                `Help me with my business: ${business.name}. What should I do next?`;

              input.focus();

            }

          },
          250
        );

      };


    $$(
      "[data-work-step]",
      page
    ).forEach(
      box => {

        box.onchange =
          () => {

            const i =
              Number(
                box.dataset.workStep
              );


            if (
              box.checked &&
              !business.completedSteps.includes(i)
            ) {

              business.completedSteps.push(
                i
              );

            }


            if (
              !box.checked
            ) {

              business.completedSteps =
                business
                  .completedSteps
                  .filter(
                    x => x !== i
                  );

            }


            bbSaveData();

            openWorkspaceUpgrade(
              business.id
            );

          };

      }
    );

    bbConnectProblemSolver(
      business.id
    );

    $("#bbSaveBusinessNotes").onclick =
      () => {

        business.notes =
          $("#bbBusinessNotes").value;

        bbSaveData();

        toast(
          "Notes saved",
          "success"
        );

      };
  }


  /* ==========================================================
     OPPORTUNITY CARDS
  ========================================================== */

  function createOpportunityCardUpgrade(
    opportunity,
    index
  ) {

    const saved =
      typeof bbIsSaved === "function" &&
      bbIsSaved(
        opportunity.id
      );


    const score =
      Math.max(
        0,
        Math.min(
          100,
          Number(
            opportunity.fitScore
          ) || 0
        )
      );


    const reasons =
      (
        opportunity.whyItFits ||
        []
      )
        .slice(0, 3)
        .map(
          x => `<li>${esc(x)}</li>`
        )
        .join("");


    return `

      <article
        class="bb-opportunity-card bb-reveal"
      >

        <div class="bb-opportunity-head">

          <div class="bb-match">
            #${index + 1} MATCH
          </div>

          <div class="bb-score">

            <span
              style="
                width:${score}%
              "
            ></span>

          </div>

        </div>


        <h3>
          ${esc(
            opportunity.title ||
            "Business opportunity"
          )}
        </h3>


        <p>
          ${esc(
            opportunity.summary ||
            "A potential business matched to your profile."
          )}
        </p>


        <div class="bb-tags">

          <span>
            💰
            ${esc(
              opportunity.estimatedStartupCost ||
              "Low startup cost"
            )}
          </span>

          <span>
            ⏱
            ${esc(
              opportunity.estimatedTimeRequirement ||
              "Flexible"
            )}
          </span>

          <span>
            🎯
            ${score}% fit
          </span>

        </div>


        ${
          reasons
            ? `

              <div class="bb-why">

                <strong>
                  Why it fits
                </strong>

                <ul>
                  ${reasons}
                </ul>

              </div>

            `
            : ""
        }


        <div class="bb-card-actions">

          <button
            class="primary-button"
            data-bb-explore="${esc(
              opportunity.id
            )}"
          >
            Explore business
            <span>→</span>
          </button>


          <button
            class="secondary-button"
            data-bb-save="${esc(
              opportunity.id
            )}"
          >
            ${
              saved
                ? "★ Saved"
                : "☆ Save"
            }
          </button>

        </div>

      </article>

    `;
  }


  function displayAnalysisUpgrade(
    result
  ) {

    const container =
      $("#results") ||
      $("#opportunityResults") ||
      $("#opportunities");


    if (!container) {
      return;
    }


    const opportunities =
      result?.opportunities ||
      [];


    container.classList.remove(
      "hidden"
    );


    container.innerHTML = `

      <div class="bb-results-header">

        <div>

          <p class="eyebrow">
            AI ANALYSIS COMPLETE
          </p>

          <h2>
            Your best opportunities
          </h2>

          <p>
            Ranked around your budget,
            skills, time and goals.
          </p>

        </div>

        <span class="bb-results-count">
          ${opportunities.length} ideas
        </span>

      </div>


      <div class="bb-opportunity-grid">

        ${opportunities
          .map(
            createOpportunityCardUpgrade
          )
          .join("")}

      </div>

    `;


    window.scrollTo({
      top:
        container.getBoundingClientRect().top +
        window.scrollY -
        24,

      behavior:
        "smooth"
    });


    connectOpportunityUpgrade(
      container
    );
  }


  function connectOpportunityUpgrade(
    container
  ) {

    $$(
      "[data-bb-save]",
      container
    ).forEach(
      button => {

        button.onclick =
          () => {

            const opportunity =
              bbFindOpportunity(
                button.dataset.bbSave
              );


            if (!opportunity) {
              return;
            }


            const saved =
              bbSaveOpportunity(
                opportunity
              );


            button.textContent =
              saved
                ? "★ Saved"
                : "☆ Save";


            toast(
              saved
                ? "Opportunity saved"
                : "Removed from saved",
              "success"
            );

          };

      }
    );


    $$(
      "[data-bb-explore]",
      container
    ).forEach(
      button => {

        button.onclick =
          () => {

            const opportunity =
              bbFindOpportunity(
                button.dataset.bbExplore
              );


            if (opportunity) {
              openOpportunityUpgrade(
                opportunity
              );
            }

          };

      }
    );
  }


  /* ==========================================================
     OPPORTUNITY MODAL
  ========================================================== */

  function openOpportunityUpgrade(
    opportunity
  ) {

    const old =
      $("#bbOpportunityModal");

    if (old) {
      old.remove();
    }


    const modal =
      document.createElement("div");

    modal.id =
      "bbOpportunityModal";

    modal.className =
      "bb-modal-backdrop";


    const reasons =
      (
        opportunity.whyItFits ||
        []
      )
        .map(
          x => `<li>${esc(x)}</li>`
        )
        .join("");


    const steps =
      (
        opportunity.suggestedNextSteps ||
        opportunity.launchPlan ||
        []
      )
        .map(
          (x, i) => `

            <li>

              <span>
                ${i + 1}
              </span>

              <div>
                ${esc(x)}
              </div>

            </li>

          `
        )
        .join("");


    const risks =
      (
        opportunity.risks ||
        []
      )
        .map(
          x => `<li>${esc(x)}</li>`
        )
        .join("");


    modal.innerHTML = `

      <div class="bb-modal">

        <button
          class="bb-modal-close"
          id="bbModalClose"
        >
          ×
        </button>


        <div class="bb-modal-top">

          <span class="bb-match">
            OPPORTUNITY
          </span>

          <span class="bb-score-large">
            ${
              Number(
                opportunity.fitScore
              ) || 0
            }% fit
          </span>

        </div>


        <h2>
          ${esc(
            opportunity.title
          )}
        </h2>


        <p class="bb-modal-summary">
          ${esc(
            opportunity.summary
          )}
        </p>


        <div class="bb-modal-grid">

          <section>

            <h4>
              Why this fits you
            </h4>

            <ul class="bb-bullet-list">
              ${
                reasons ||
                "<li>No specific reasons returned.</li>"
              }
            </ul>

          </section>


          <section>

            <h4>
              What it takes
            </h4>

            <div class="bb-detail-pills">

              <span>
                💰
                ${esc(
                  opportunity.estimatedStartupCost ||
                  "Flexible"
                )}
              </span>

              <span>
                ⏱
                ${esc(
                  opportunity.estimatedTimeRequirement ||
                  "Flexible"
                )}
              </span>

              <span>
                📈
                ${esc(
                  opportunity.incomePotential ||
                  "Variable"
                )}
              </span>

            </div>

          </section>

        </div>


        ${
          steps
            ? `

              <section class="bb-modal-section">

                <h4>
                  First steps
                </h4>

                <ol class="bb-step-list">
                  ${steps}
                </ol>

              </section>

            `
            : ""
        }


        ${
          risks
            ? `

              <section class="bb-modal-section">

                <h4>
                  Watch-outs
                </h4>

                <ul class="bb-bullet-list">
                  ${risks}
                </ul>

              </section>

            `
            : ""
        }


        <div class="bb-modal-actions">

          <button
            class="secondary-button"
            id="bbModalSave"
          >
            ${
              bbIsSaved(
                opportunity.id
              )
                ? "★ Saved"
                : "☆ Save"
            }
          </button>


          <button
            class="primary-button"
            id="bbModalBuild"
          >
            Build this business
            <span>→</span>
          </button>

        </div>

      </div>

    `;


    document.body.appendChild(
      modal
    );


    requestAnimationFrame(() => {
      modal.classList.add(
        "is-visible"
      );
    });


    const close =
      () => {

        modal.classList.remove(
          "is-visible"
        );

        setTimeout(
          () => modal.remove(),
          180
        );

      };


    $("#bbModalClose").onclick =
      close;


    modal.onclick =
      e => {

        if (
          e.target === modal
        ) {
          close();
        }

      };


    $("#bbModalSave").onclick =
      () => {

        const saved =
          bbSaveOpportunity(
            opportunity
          );

        $("#bbModalSave").textContent =
          saved
            ? "★ Saved"
            : "☆ Save";

        toast(
          saved
            ? "Opportunity saved"
            : "Removed from saved",
          "success"
        );

      };


    $("#bbModalBuild").onclick =
      () => {

        close();

        bbStartBusiness(
          opportunity
        );

        toast(
          "Business workspace created",
          "success"
        );

      };
  }


  /* ==========================================================
     REAL AI ANALYSIS
  ========================================================== */

  async function runAIUpgrade() {

    if (!currentSession) {

      openAuth(
        "login"
      );

      showAuthMessage(
        "Please log in before analyzing opportunities."
      );

      return null;
    }


    const button =
      $("#page-discover .full-button");


    if (
      button?.disabled
    ) {
      return null;
    }


    showLoadingOverlay();


    if (button) {

      button.disabled =
        true;

      button.innerHTML = `
        <span class="bb-spinner"></span>
        Analyzing your profile…
      `;

    }


    try {

      const profile =
        bbGetUserProfile();


      const context =
        bbBuildAIContext(
          profile
        );


      const sessionResult =
        await supabaseClient.auth.getSession();


      const session =
        sessionResult?.data?.session;


      if (!session) {
        throw new Error(
          "Your session expired. Please log in again."
        );
      }


      const response =
        await fetch(
          `${SUPABASE_URL}/functions/v1/analyze-business`,
          {

            method:
              "POST",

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

                type:
                  "opportunity_analysis",

                ...profile,

                aiContext:
                  context

              })

          }
        );


      const data =
        await response
          .json()
          .catch(
            () => ({})
          );


      if (!response.ok) {

        throw new Error(
          data?.error?.message ||
          data?.error ||
          `AI request failed (${response.status}).`
        );

      }


      const result =
        bbNormalizeAnalysis(
          data,
          profile
        );


      if (!result.ok) {

        throw new Error(
          result.error ||
          "The AI response was not usable."
        );

      }


      window.bbCurrentAnalysis =
        result;


      bbData.analyses.push(
        result
      );


      bbData.analyses =
        bbData.analyses.slice(
          -20
        );


      bbSaveData();


      displayAnalysisUpgrade(
        result
      );


      toast(
        "Your opportunities are ready",
        "success"
      );


      return result;

    } catch (err) {

      const container =
        $("#results");


      if (container) {

        container.classList.remove(
          "hidden"
        );


        container.innerHTML = `

          <div class="bb-error bb-card">

            <div>
              ⚠️
            </div>

            <div>

              <h3>
                AI analysis couldn't run
              </h3>

              <p>
                ${esc(
                  err.message ||
                  "Something went wrong."
                )}
              </p>

              <button
                class="primary-button"
                id="bbRetry"
              >
                Try again
              </button>

            </div>

          </div>

        `;


        $("#bbRetry").onclick =
          runAIUpgrade;

      }


      toast(
        err.message ||
        "AI request failed",
        "error"
      );


      return null;

    } finally {

      hideLoadingOverlay();


      if (button) {

        button.disabled =
          false;

        button.innerHTML = `
          Analyze my opportunities
          <span>→</span>
        `;

      }

    }
  }


  /* ==========================================================
     OVERRIDES
  ========================================================== */

  function overrideFunctions() {

    window.findBusinesses =
      runAIUpgrade;

    window.bbRunAIAnalysis =
      runAIUpgrade;

    window.bbDisplayAnalysis =
      displayAnalysisUpgrade;

    window.bbConnectOpportunityButtons =
      connectOpportunityUpgrade;

    window.bbShowOpportunity =
      openOpportunityUpgrade;

    window.bbOpenWorkspace =
      openWorkspaceUpgrade;

    window.bbRenderBusinesses =
      renderBusinessesUpgrade;


    const oldShowPage =
      window.showPage;


    window.showPage =
      async function(pageName) {

        if (
          pageName === "assistant"
        ) {
          replaceAssistantPage();
        }

        if (
          pageName === "profile"
        ) {
          replaceProfilePage();
        }

        if (
          pageName === "settings"
        ) {
          replaceSettingsPage();
        }

        if (
          pageName === "businesses"
        ) {
          renderBusinessesUpgrade();
        }


        const result =
          await oldShowPage(
            pageName
          );


        if (
          pageName === "assistant"
        ) {
          replaceAssistantPage();
        }

        if (
          pageName === "profile"
        ) {
          replaceProfilePage();
        }

        if (
          pageName === "settings"
        ) {
          replaceSettingsPage();
        }

        if (
          pageName === "businesses"
        ) {
          renderBusinessesUpgrade();
        }


        injectShellEnhancements();


        return result;
      };
  }


  /* ==========================================================
     START UPGRADE
  ========================================================== */

  function bootUpgrade() {

    try {
      bbLoadData();
    } catch {}


    overrideFunctions();

    injectShellEnhancements();

    replaceAssistantPage();

    replaceProfilePage();

    replaceSettingsPage();

    renderBusinessesUpgrade();

    connectGlobalUI();


    if (
      localStorage.getItem(
        "bb_reduce_motion"
      ) === "1"
    ) {

      document.body.classList.add(
        "reduce-motion"
      );

    }


    console.log(
      "Business Builder UI/UX upgrade loaded."
    );
  }


  function connectGlobalUI() {

    document.addEventListener(
      "click",
      e => {

        const button =
          e.target.closest(
            "button"
          );


        if (!button) return;


        if (
          button.classList.contains(
            "primary-button"
          ) ||
          button.classList.contains(
            "secondary-button"
          )
        ) {

          button.classList.remove(
            "bb-click"
          );

          void button.offsetWidth;

          button.classList.add(
            "bb-click"
          );

        }

      }
    );

  }


  if (
    document.readyState ===
    "loading"
  ) {

    document.addEventListener(
      "DOMContentLoaded",
      bootUpgrade
    );

  } else {

    bootUpgrade();

  }

})();

// ============================================================
// WORKSPACE AI PROBLEM SOLVER
// ============================================================

function bbConnectProblemSolver(businessId) {

    const input =
        document.getElementById("bbProblemInput");

    const button =
        document.getElementById("bbSolveProblem");

    const responseBox =
        document.getElementById("bbProblemResponse");


    if (!input || !button || !responseBox) {
        return;
    }


    async function solve() {

        const problem =
            input.value.trim();


        if (!problem) {

            toast(
                "Tell me what you're stuck on first.",
                "warning"
            );

            return;
        }


        const business =
            bbData.businesses.find(
                b => b.id === businessId
            );


        if (!business) {

            toast(
                "Business could not be found.",
                "error"
            );

            return;
        }


        button.disabled = true;
        button.textContent = "Thinking...";


        responseBox.classList.remove("hidden");

        responseBox.textContent =
            "Business Builder AI is analyzing your situation...";


        const completed =
            Array.isArray(business.completedSteps)
                ? business.completedSteps
                : [];


        const steps =
            Array.isArray(business.launchPlan)
                ? business.launchPlan
                : [];


        const currentStep =
            steps[completed.length] ||
            "Determine the next most important step.";


        const workspaceContext = `

BUSINESS:
${business.name}

DESCRIPTION:
${business.description || ""}

STATUS:
${business.status || "Planning"}

PROGRESS:
${business.progress || 0}%

COMPLETED STEPS:
${completed
    .map(index => steps[index] || "")
    .join("\n")}

CURRENT NEXT STEP:
${currentStep}

USER'S PROBLEM:
${problem}

INSTRUCTIONS:

Help this user solve the problem specifically for
this business.

Be beginner-friendly.

Do not assume they already know how to do something.

If coding is required, explain the technology and
what they should do next.

If a free tool or website would help, recommend one.

Give practical steps.

Focus on the most useful immediate action.

Do not overwhelm the user with unnecessary information.

`;


        try {

            const answer =
                await bbAskAssistant(
                    workspaceContext
                );


            if (!answer) {
                throw new Error(
                    "No AI response."
                );
            }


            responseBox.textContent =
                answer;


        } catch (error) {

            console.error(
                "Problem Solver error:",
                error
            );


            responseBox.textContent =
                "I couldn't reach the AI right now. Please try again.";

        }


        button.disabled = false;
        button.textContent = "Solve Problem →";
    }


    button.onclick = solve;


    input.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                solve();

            }

        }
    );
}