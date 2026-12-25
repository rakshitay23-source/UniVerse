
// ==========================================
// UNIVERSE - BACKEND JAVASCRIPT
// ==========================================


// 1. SUPABASE CONFIGURATION


// 2. GET HTML ELEMENTS

const registrationSection =
    document.getElementById("registrationSection");

const registrationForm =
    document.getElementById("registrationForm");

const loginForm =
    document.getElementById("loginForm");
    // OTP ELEMENTS

const otpBox =
    document.getElementById("otpBox");

const otpForm =
    document.getElementById("otpForm");

const otpInput =
    document.getElementById("otpInput");

const resendOtpBtn =
    document.getElementById("resendOtpBtn");

const backToAuthBtn =
    document.getElementById("backToAuthBtn");

// OTP STATE

let pendingOtpEmail = "";
let pendingOtpMode = "";

const registerBox =
    document.getElementById("registerBox");

const loginBox =
    document.getElementById("loginBox");const SUPABASE_URL =
    "https://abjbfezftjzsgdgrjmyd.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_BtPQeuGDDWu_siUv2eW9-w_WYQxcluR";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("UniVerse connected to Supabase!");



const showRegisterBtn =
    document.getElementById("showRegisterBtn");

const showLoginBtn =
    document.getElementById("showLoginBtn");

const authMessage =
    document.getElementById("authMessage");

const dashboard =
    document.getElementById("dashboard");

const studentWelcome =
    document.getElementById("studentWelcome");

const studentDetails =
    document.getElementById("studentDetails");

const eventsContainer =
    document.getElementById("eventsContainer");

const remindersContainer =
    document.getElementById("remindersContainer");

const logoutBtn =
    document.getElementById("logoutBtn");


// 3. APPLICATION STATE

let currentProfile = null;
let handledSessionUserId = null;


// 4. HELPER FUNCTIONS

function showMessage(message, isError = false) {

    authMessage.textContent = message;

    authMessage.style.color =
        isError ? "#dc2626" : "#15803d";
}


function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );
}


function formatDate(dateValue) {

    if (!dateValue) {
        return "Not specified";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}


function safeRegistrationURL(url) {

    if (!url) {
        return null;
    }

    try {

        const parsedURL = new URL(url);

        if (
            parsedURL.protocol === "https:" ||
            parsedURL.protocol === "http:"
        ) {
            return parsedURL.href;
        }

    } catch (error) {
        return null;
    }

    return null;
}


// 5. SWITCH BETWEEN REGISTER AND LOGIN

showRegisterBtn.addEventListener("click", function () {

    registerBox.hidden = false;
    loginBox.hidden = true;

    showRegisterBtn.classList.add("active");
    showLoginBtn.classList.remove("active");

    showMessage("");

});

showLoginBtn.addEventListener("click", function () {

    registerBox.hidden = true;
    loginBox.hidden = false;

    showLoginBtn.classList.add("active");
    showRegisterBtn.classList.remove("active");

    showMessage("");

});


// 6. STUDENT REGISTRATION WITH OTP

registrationForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    
const studentDetailsData = {
    full_name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim().toLowerCase(),
    mobile: document.getElementById("mobile").value.trim(),
    admission_number: document.getElementById("admissionNumber").value.trim().toUpperCase(),
    branch: document.getElementById("branch").value,
    study_year: document.getElementById("year").value
};

if (!/^\d{10}$/.test(studentDetailsData.mobile)) {
    showMessage("Please enter a valid 10-digit mobile number.", true);
    return;
}
if (!/^[A-Z0-9]{13}$/i.test(studentDetailsData.admission_number)) {
    showMessage(
        "Please enter a valid 13-character admission number.",
        true
    );
    return;
}
if (
    !studentDetailsData.full_name ||
    !studentDetailsData.email ||
    !studentDetailsData.admission_number ||
    !studentDetailsData.branch ||
    !studentDetailsData.study_year
) {
    showMessage("Please complete all registration fields.", true);
    return;
}


    
try {

    showMessage("Verifying your admission number...");

    const { data: isValid, error: verificationError } =
        await supabaseClient.rpc("verify_admission", {
            p_admission_number: studentDetailsData.admission_number,
            p_branch: studentDetailsData.branch
        });

    if (verificationError) {
        throw verificationError;
    }

    if (!isValid) {
        showMessage(
            "Invalid admission number or branch. Please check your details.",
            true
        );
        return;
    }

    showMessage("Sending your verification code...");

    localStorage.setItem(
        "pendingStudentDetails",
        JSON.stringify(studentDetailsData)
    );

    const { error } = await supabaseClient.auth.signInWithOtp({
        email: studentDetailsData.email,
        options: {
            shouldCreateUser: true
        }
    });

    if (error) throw error;

    pendingOtpEmail = studentDetailsData.email;
    pendingOtpMode = "register";

    registerBox.hidden = true;
    loginBox.hidden = true;
    otpBox.hidden = false;

    otpInput.value = "";

    showMessage("A 6-digit verification code has been sent to your email.");

} catch (error) {

    console.error("Registration error:", error);

    showMessage(
        error.message || "Unable to verify admission number or send OTP.",
        true
    );

    }

});



// 7. EXISTING STUDENT LOGIN WITH OTP

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail")
        .value.trim().toLowerCase();

    if (!email) {
        showMessage("Please enter your registered email.", true);
        return;
    }

    try {

        showMessage("Sending your login OTP...");

        const { error } = await supabaseClient.auth.signInWithOtp({
            email: email,
            options: {
                shouldCreateUser: false
            }
        });

        if (error) throw error;

        pendingOtpEmail = email;
        pendingOtpMode = "login";

        registerBox.hidden = true;
        loginBox.hidden = true;
        otpBox.hidden = false;

        otpInput.value = "";

        showMessage("A 6-digit login code has been sent to your email.");

    } catch (error) {

        showMessage(error.message || "Unable to send login OTP.", true);

    }

});


// 7A. VERIFY OTP

otpForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const token = otpInput.value.trim();

    if (!/^\d{6}$/.test(token)) {
        showMessage("Please enter a valid 6-digit OTP.", true);
        return;
    }

    try {

        showMessage("Verifying your OTP...");

        const { data, error } = await supabaseClient.auth.verifyOtp({
            email: pendingOtpEmail,
            token: token,
            type: "email"
        });

        if (error) throw error;

        if (data.session) {
            showMessage("Email verified successfully. Opening your dashboard...");
        }

    } catch (error) {

        showMessage(error.message || "Invalid or expired OTP.", true);

    }

});


// 7B. RESEND OTP

resendOtpBtn.addEventListener("click", async function () {

    if (!pendingOtpEmail) {
        showMessage("Please start registration or login again.", true);
        return;
    }

    try {

        showMessage("Sending a new OTP...");

        const { error } = await supabaseClient.auth.signInWithOtp({
            email: pendingOtpEmail,
            options: {
                shouldCreateUser: pendingOtpMode === "register"
            }
        });

        if (error) throw error;

        otpInput.value = "";

        showMessage("A new OTP has been sent to your email.");

    } catch (error) {

        showMessage(error.message || "Unable to resend OTP.", true);

    }

});


// 7C. BACK TO REGISTRATION OR LOGIN

backToAuthBtn.addEventListener("click", function () {

    otpBox.hidden = true;

    if (pendingOtpMode === "register") {
        registerBox.hidden = false;
        loginBox.hidden = true;
    } else {
        registerBox.hidden = true;
        loginBox.hidden = false;
    }

    otpInput.value = "";

    showMessage("");

});

// 8. SAVE STUDENT PROFILE

async function saveStudentProfile(user) {

    const storedDetails =
        localStorage.getItem("pendingStudentDetails");

    if (!storedDetails) {
        return;
    }

    let details;

    try {
        details = JSON.parse(storedDetails);
    } catch (error) {
        console.error("Invalid saved registration details.");
        localStorage.removeItem("pendingStudentDetails");
        return;
    }

    if (
        details.email?.toLowerCase() !==
        user.email?.toLowerCase()
    ) {
        return;
    }

    const profileData = {

        id: user.id,

        full_name: details.full_name,

        email: user.email,

        mobile: details.mobile,

        admission_number: details.admission_number,

        branch: details.branch,

        study_year: details.study_year

    };

    const { error } = await supabaseClient
        .from("profiles")
        .upsert(profileData, {
            onConflict: "id"
        });

    if (error) {

        console.error(
            "Profile saving error:",
            error.message
        );

        throw error;
    }

    localStorage.removeItem("pendingStudentDetails");

    console.log("Student profile saved successfully.");

}


// 9. FETCH STUDENT PROFILE

async function getStudentProfile(user) {

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();


    if (error) {

        console.error(
            "Profile fetching error:",
            error.message
        );

        throw error;
    }


    return data;

}


// 10. DISPLAY STUDENT PROFILE
// 10. DISPLAY STUDENT PROFILE

function displayStudentProfile(profile) {

    studentWelcome.textContent =
        `Welcome, ${profile.full_name}!`;

    studentDetails.innerHTML = `

        <div class="profile-information">

            <p>
                <strong>Name:</strong>
                ${escapeHTML(profile.full_name || "Not available")}
            </p>

            <p>
                <strong>Email:</strong>
                ${escapeHTML(profile.email || "Not available")}
            </p>

            <p>
                <strong>Mobile:</strong>
                ${escapeHTML(profile.mobile || "Not available")}
            </p>
            <p>
    <strong>Admission Number:</strong>
    ${escapeHTML(profile.admission_number || "Not available")}
</p>

            <p>
                <strong>Branch:</strong>
                ${escapeHTML(profile.branch || "Not available")}
            </p>

            <p>
                <strong>Year:</strong>
                ${escapeHTML(profile.study_year || "Not available")}
            </p>

        </div>

    `;

}


// 11. FETCH AND DISPLAY EVENTS

async function loadEvents(profile) {

    eventsContainer.textContent = "Loading events...";

    remindersContainer.textContent =
        "Loading reminders...";


    const { data: events, error } =
        await supabaseClient
            .from("events")
            .select("*")
            .order("start_at", {
                ascending: true
            });


    if (error) {

        console.error(
            "Event loading error:",
            error.message
        );

        eventsContainer.textContent =
            "Unable to load events. Please try again later.";

        remindersContainer.textContent =
            "Reminders are currently unavailable.";

        return;
    }


    const now = new Date();


    // Filter events by branch, year and date.

    const relevantEvents = (events || []).filter(
    event => {

        const eventDate = new Date(event.start_at);

        const branchMatches =
            !event.branch ||
            event.branch === "All" ||
            event.branch === profile.branch;

        const yearMatches =
            !event.study_year ||
            event.study_year === "All" ||
            String(event.study_year) ===
                String(profile.study_year);

        return (
            !Number.isNaN(eventDate.getTime()) &&
            eventDate >= now &&
            branchMatches &&
            yearMatches
        );
    }
);

    if (relevantEvents.length === 0) {

        eventsContainer.innerHTML = `
            <p>
                No upcoming events are currently available
                for your branch and year.
            </p>
        `;

        remindersContainer.innerHTML = `
            <p>No upcoming registration deadlines.</p>
        `;

        return;
    }


    let eventHTML = "";
    let reminderHTML = "";


    relevantEvents.forEach(event => {

        const deadline =
            event.registration_deadline
                ? new Date(event.registration_deadline)
                : null;


        const deadlineValid =
            deadline &&
            !Number.isNaN(deadline.getTime());


        const registrationOpen =
            !deadlineValid || deadline >= now;


        const registrationURL =
            safeRegistrationURL(event.registration_url);


        
eventHTML += `

    <article class="event-card">

        <h4>${escapeHTML(event.title)}</h4>

        <p>
            ${escapeHTML(event.description || "No description available.")}
        </p>

        <p>
            <strong>Venue:</strong>
            ${escapeHTML(event.venue)}
        </p>

        <p>
    <strong>Event Date:</strong>
    ${
        event.event_code === "EVT020"
            ? "8–9 April 2027 (Time: To Be Announced)"
            : formatDate(event.start_at)
    }
</p>

        <p>
            <strong>Registration Deadline:</strong>
            ${
                deadlineValid
                    ? formatDate(event.registration_deadline)
                    : "Not specified"
            }
        </p>

        <p>
            <strong>Status:</strong>
            ${
                registrationOpen
                    ? "Registration Open"
                    : "Registration Closed"
            }
        </p>

        <button
            type="button"
            class="view-event-btn"
            data-event-id="${escapeHTML(event.id)}"
        >
            View Details
        </button>

        ${
            registrationURL && registrationOpen
                ? `
                    <a
                        href="${escapeHTML(registrationURL)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Register for Event
                    </a>
                `
                : ""
        }

    </article>

`;



        if (
            deadlineValid &&
            deadline >= now
        ) {

            reminderHTML += `

                <div class="reminder-card">

                    <h4>${escapeHTML(event.title)}</h4>

                    <p>
                        Registration deadline:
                        ${formatDate(event.registration_deadline)}
                    </p>

                </div>

            `;

        }

    });




    eventsContainer.innerHTML = eventHTML;
  // EVENT DETAILS POPUP

const viewEventButtons =
    eventsContainer.querySelectorAll(".view-event-btn");

viewEventButtons.forEach(button => {

    button.addEventListener("click", function () {

        const selectedEvent = relevantEvents.find(
            event => String(event.id) === this.dataset.eventId
        );

        if (!selectedEvent) return;

        document.getElementById("detailEventTitle").textContent =
            selectedEvent.title || "Untitled Event";

        document.getElementById("detailEventDescription").textContent =
            selectedEvent.description || "No description available.";

        document.getElementById("detailEventDate").textContent =
            formatDate(selectedEvent.start_at);

        document.getElementById("detailEventVenue").textContent =
            selectedEvent.venue || "Not specified";

        document.getElementById("detailEventOrganiser").textContent =
            selectedEvent.organiser || "Not specified";

        document.getElementById("eventDetailsModal").hidden = false;

    });

});


    remindersContainer.innerHTML =
        reminderHTML ||
        "<p>No upcoming registration deadlines.</p>";

}


// 12. SHOW DASHBOARD

async function showDashboard(user) {

    if (handledSessionUserId === user.id) {
        return;
    }


    handledSessionUserId = user.id;


    try {

        registrationSection.hidden = true;

        dashboard.hidden = false;


        // Save registration details if available.

        await saveStudentProfile(user);
        console.log("Step 1: Profile saving completed.");


        // Fetch profile from Supabase.

        const profile = await getStudentProfile(user);
     console.log("Step 2: Profile fetching completed.", profile);

        if (!profile) {

            dashboard.hidden = true;

            registrationSection.hidden = false;

            showMessage(
                "Student profile not found. Please register first or contact support.",
                true
            );

            handledSessionUserId = null;

            return;
        }


        currentProfile = profile;


        displayStudentProfile(profile);


        await loadEvents(profile);


        console.log(
            "Student dashboard loaded successfully."
        );


    } catch (error) {

        console.error(
            "Dashboard error:",
            error
        );


        dashboard.hidden = true;

        registrationSection.hidden = false;

        showMessage(
            error.message ||
            "Unable to load your dashboard.",
            true
        );


        handledSessionUserId = null;

    }

}


// 13. AUTHENTICATION SESSION LISTENER

supabaseClient.auth.onAuthStateChange(
    async function (event, session) {

        if (session?.user) {

            // Avoid running Supabase queries directly
            // inside the authentication callback.

            setTimeout(() => {
                showDashboard(session.user);
            }, 0);

        } else {

            handledSessionUserId = null;

            currentProfile = null;

            dashboard.hidden = true;

            registrationSection.hidden = false;

        }

    }
);


// 14. CHECK EXISTING SESSION

async function checkExistingSession() {

    const {
        data: { session },
        error
    } = await supabaseClient.auth.getSession();


    if (error) {

        console.error(
            "Session checking error:",
            error.message
        );

        return;
    }


    if (session?.user) {

        await showDashboard(session.user);

    }

}


// 15. LOGOUT

logoutBtn.addEventListener(
    "click",
    async function () {

        logoutBtn.disabled = true;

        logoutBtn.textContent = "Logging out...";


        try {

            const { error } =
                await supabaseClient.auth.signOut();


            if (error) {
                throw error;
            }


            currentProfile = null;

            handledSessionUserId = null;


            dashboard.hidden = true;

            registrationSection.hidden = false;

            registerBox.hidden = false;

            loginBox.hidden = true;

            registrationForm.reset();

            loginForm.reset();

            showMessage("You have successfully logged out.");


        } catch (error) {

            showMessage(
                error.message || "Logout failed.",
                true
            );

        } finally {

            logoutBtn.disabled = false;

            logoutBtn.textContent = "Logout";

        }

    }
);


// 16. START APPLICATION

checkExistingSession();


// SIDEBAR PAGE NAVIGATION

const navLinks = document.querySelectorAll(".nav-link");

const dashboardHome = document.getElementById("dashboardHome");
const dashboardBanner = document.querySelector(".dashboard-banner");
const dashboardOverview = document.getElementById("dashboardOverview");


const profileSection = document.getElementById("profileSection");
const eventsSection = document.getElementById("eventsSection");
const remindersSection = document.getElementById("remindersSection");

function showPage(page) {

    // Keep the topbar visible on every dashboard page.
    dashboardHome.hidden = false;

    dashboardBanner.hidden = page !== "dashboardHome";
dashboardOverview.hidden = page !== "dashboardHome";
    profileSection.hidden = page !== "profileSection";
    eventsSection.hidden = page !== "eventsSection";
    remindersSection.hidden = page !== "remindersSection";

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === "#" + page
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

navLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const page = this.getAttribute("href").substring(1);

        showPage(page);

    });

});
// DASHBOARD SHORTCUT NAVIGATION

const shortcutLinks = document.querySelectorAll(".dashboard-shortcut");

shortcutLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const page = this.getAttribute("href").substring(1);

        showPage(page);

    });

});

showPage("dashboardHome");

// CLOSE EVENT DETAILS POPUP

const eventDetailsModal =
    document.getElementById("eventDetailsModal");

const closeEventModal =
    document.getElementById("closeEventModal");

closeEventModal.addEventListener("click", function () {
    eventDetailsModal.hidden = true;
});

eventDetailsModal.addEventListener("click", function (event) {
    if (event.target === eventDetailsModal) {
        eventDetailsModal.hidden = true;
    }
});
