
// ==========================================
// UNIVERSE - COMPLETE UPDATED BACKEND JAVASCRIPT
// ==========================================


// 1. SUPABASE CONFIGURATION

const SUPABASE_URL =
    "https://abjbfezftjzsgdgrjmyd.supabase.co";

// Keep your existing publishable key.
const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_BtPQeuGDDWu_siUv2eW9-w_WYQxcluR";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("UniVerse connected to Supabase!");



 // 2. GET HTML ELEMENTS

const getElement = id => document.getElementById(id);

const registrationSection = getElement("registrationSection");
const registrationForm = getElement("registrationForm");
const loginForm = getElement("loginForm");

const otpBox = getElement("otpBox");
const otpForm = getElement("otpForm");
const otpInput = getElement("otpInput");
const resendOtpBtn = getElement("resendOtpBtn");
const backToAuthBtn = getElement("backToAuthBtn");

const setPasswordBox = getElement("setPasswordBox");
const setPasswordForm = getElement("setPasswordForm");

const registerBox = getElement("registerBox");
const loginBox = getElement("loginBox");

const showRegisterBtn = getElement("showRegisterBtn");
const showLoginBtn = getElement("showLoginBtn");
const authMessage = getElement("authMessage");

const dashboard = getElement("dashboard");

const adminDashboard = getElement("adminDashboard");
const adminMenuLabel = getElement("adminMenuLabel");
const adminNavigation = getElement("adminNavigation");

const adminStudentCount = getElement("adminStudentCount");
const adminEventCount = getElement("adminEventCount");
const adminStudentsContainer = getElement("adminStudentsContainer");
const adminEventsContainer = getElement("adminEventsContainer");

const studentWelcome = getElement("studentWelcome");
const studentDetails = getElement("studentDetails");
const eventsContainer = getElement("eventsContainer");
const remindersContainer = getElement("remindersContainer");

const logoutBtn = getElement("logoutBtn");

const dashboardHome = getElement("dashboardHome");
const dashboardBanner = document.querySelector(".dashboard-banner");
const dashboardOverview = getElement("dashboardOverview");

const profileSection = getElement("profileSection");
const eventsSection = getElement("eventsSection");
const remindersSection = getElement("remindersSection");

const eventDetailsModal = getElement("eventDetailsModal");
const closeEventModal = getElement("closeEventModal");


// 3. APPLICATION STATE

let currentProfile = null;
let currentAdminRole = null;
let isAdminUser = false;

let handledSessionUserId = null;

let pendingOtpEmail = "";
let pendingOtpMode = "";
let isSettingPassword =
    localStorage.getItem("universe_password_setup_pending") === "true";


// 4. HELPER FUNCTIONS

function showMessage(message, isError = false) {

    if (!authMessage) return;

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

    if (!url) return null;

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


function setHidden(element, hidden) {

    if (element) {
        element.hidden = hidden;
    }

}


// 5. REGISTER / LOGIN SWITCHING

if (showRegisterBtn) {

    showRegisterBtn.addEventListener("click", function () {

        setHidden(registerBox, false);
        setHidden(loginBox, true);

        showRegisterBtn.classList.add("active");
        showLoginBtn?.classList.remove("active");

        showMessage("");

    });

}


if (showLoginBtn) {

    showLoginBtn.addEventListener("click", function () {

        setHidden(registerBox, true);
        setHidden(loginBox, false);

        showLoginBtn.classList.add("active");
        showRegisterBtn?.classList.remove("active");

        showMessage("");

    });

}


// 6. STUDENT REGISTRATION

if (registrationForm) {

    registrationForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const studentDetailsData = {

                full_name:
                    getElement("name")?.value.trim(),

                email:
                    getElement("email")?.value.trim().toLowerCase(),

                mobile:
                    getElement("mobile")?.value.trim(),

                admission_number:
                    getElement("admissionNumber")?.value
                        .trim()
                        .toUpperCase(),

                branch:
                    getElement("branch")?.value,

                study_year:
                    getElement("year")?.value

            };


            if (
                !studentDetailsData.full_name ||
                !studentDetailsData.email ||
                !studentDetailsData.mobile ||
                !studentDetailsData.admission_number ||
                !studentDetailsData.branch ||
                !studentDetailsData.study_year
            ) {

                showMessage(
                    "Please complete all registration fields.",
                    true
                );

                return;
            }


            if (!/^\d{10}$/.test(studentDetailsData.mobile)) {

                showMessage(
                    "Please enter a valid 10-digit mobile number.",
                    true
                );

                return;
            }


            const admissionPrefixes = {

                "1": "2026B",
                "2": "2025B",
                "3": "2024B",
                "4": "2023B"

            };


            const expectedPrefix =
                admissionPrefixes[studentDetailsData.study_year];


            if (
                !expectedPrefix ||
                studentDetailsData.admission_number.length !== 13 ||
                !studentDetailsData.admission_number.startsWith(expectedPrefix) ||
                !/^[A-Z0-9]{13}$/.test(
                    studentDetailsData.admission_number
                )
            ) {

                showMessage(
                    "Admission number does not match your selected study year.",
                    true
                );

                return;
            }


            try {

                showMessage("Verifying your admission number...");


                const {
                    data: isValid,
                    error: verificationError
                } = await supabaseClient.rpc(
                    "verify_admission",
                    {
                        p_admission_number:
                            studentDetailsData.admission_number,

                        p_branch:
                            studentDetailsData.branch
                    }
                );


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


                localStorage.setItem(
                    "pendingStudentDetails",
                    JSON.stringify(studentDetailsData)
                );


                showMessage("Sending your verification code...");


                const { error } =
                    await supabaseClient.auth.signInWithOtp({

                        email: studentDetailsData.email,

                        options: {
                            shouldCreateUser: true
                        }

                    });


                if (error) throw error;


                pendingOtpEmail = studentDetailsData.email;
                pendingOtpMode = "register";

                setHidden(registerBox, true);
                setHidden(loginBox, true);
                setHidden(otpBox, false);

                if (otpInput) {
                    otpInput.value = "";
                }

                showMessage(
                    "A 6-digit verification code has been sent to your email."
                );


            } catch (error) {

                console.error("Registration error:", error);

                showMessage(
                    error.message ||
                    "Unable to verify admission number or send OTP.",
                    true
                );

            }

        }
    );

}



// 7. EXISTING STUDENT LOGIN

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const email = getElement("loginEmail")
                ?.value.trim().toLowerCase();

            const password = getElement("loginPassword")
                ?.value;


            if (!email || !password) {

                showMessage(
                    "Please enter your email and password.",
                    true
                );

                return;
            }


            try {

                showMessage("Signing in...");


                const { data, error } =
                    await supabaseClient.auth.signInWithPassword({

                        email: email,
                        password: password

                    });


                if (error) throw error;


                if (data.user) {

                    showMessage(
                        "Login successful. Opening your dashboard..."
                    );

                }


            } catch (error) {

                console.error("Login error:", error);

                showMessage(
                    error.message ||
                    "Unable to sign in. Please check your email and password.",
                    true
                );

            }

        }
    );

}


// 8. EXISTING STUDENT PASSWORD SETUP

const setupPasswordBtn = getElement("setupPasswordBtn");

if (setupPasswordBtn) {

    setupPasswordBtn.addEventListener(
        "click",
        async function () {

            const email = getElement("loginEmail")
                ?.value.trim().toLowerCase();

            if (!email) {

                showMessage(
                    "Please enter your registered email first.",
                    true
                );

                return;
            }

            try {

                showMessage("Sending password setup verification code...");

                const { error } =
                    await supabaseClient.auth.signInWithOtp({

                        email: email,

                        options: {
                            shouldCreateUser: false
                        }

                    });

                if (error) throw error;

                pendingOtpEmail = email;
                pendingOtpMode = "setup";

                setHidden(registerBox, true);
                setHidden(loginBox, true);
                setHidden(otpBox, false);
                setHidden(setPasswordBox, true);

                if (otpInput) {
                    otpInput.value = "";
                }

                showMessage(
                    "A verification code has been sent to your email."
                );

            } catch (error) {

                console.error("Password setup error:", error);

                showMessage(
                    error.message ||
                    "Unable to send verification code.",
                    true
                );

            }

        }
    );

}



// 9. OTP VERIFICATION

if (otpForm) {

    otpForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const token = otpInput?.value.trim();


            if (!/^\d{6}$/.test(token || "")) {

                showMessage(
                    "Please enter a valid 6-digit OTP.",
                    true
                );

                return;
            }


            if (!pendingOtpEmail) {

                showMessage(
                    "Please start registration or password setup again.",
                    true
                );

                return;
            }


            try {

                showMessage("Verifying your OTP...");

                // Prevent automatic dashboard opening
                isSettingPassword = true;


                const { data, error } =
                    await supabaseClient.auth.verifyOtp({

                        email: pendingOtpEmail,
                        token: token,
                        type: "email"

                    });


                if (error) throw error;


                if (data.session) {
                    localStorage.setItem(
    "universe_password_setup_pending",
    "true"
);
                    setHidden(registerBox, true);
                    const passwordSetupEmail = getElement("passwordSetupEmail");

if (passwordSetupEmail) {
    passwordSetupEmail.value = pendingOtpEmail;
}
                    setHidden(loginBox, true);
                    setHidden(otpBox, true);
                    setHidden(setPasswordBox, false);

                    if (getElement("newPassword")) {
                        getElement("newPassword").value = "";
                    }

                    if (getElement("confirmPassword")) {
                        getElement("confirmPassword").value = "";
                    }

                    showMessage(
                        "Email verified successfully. Please create your password."
                    );

                } else {

                    isSettingPassword = false;

                    showMessage(
                        "Verification completed, but no session was created. Please try again.",
                        true
                    );

                }


            } catch (error) {

                isSettingPassword = false;

                console.error("OTP verification error:", error);

                showMessage(
                    error.message || "Invalid or expired OTP.",
                    true
                );

            }

        }
    );

}


 // 10. SET PASSWORD

if (setPasswordForm) {

    setPasswordForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const newPassword =
                getElement("newPassword")?.value;

            const confirmPassword =
                getElement("confirmPassword")?.value;


            if (!newPassword || newPassword.length < 8) {

                showMessage(
                    "Password must contain at least 8 characters.",
                    true
                );

                return;
            }


            if (newPassword !== confirmPassword) {

                showMessage(
                    "Passwords do not match. Please try again.",
                    true
                );

                return;
            }


            try {

                showMessage("Setting up your password...");

                const { data, error } =
                    await supabaseClient.auth.updateUser({
                        password: newPassword
                    });

                if (error) throw error;

                if (!data.user) {
                    throw new Error(
                        "Unable to retrieve your account details."
                    );
                }

                isSettingPassword = false;

localStorage.removeItem(
    "universe_password_setup_pending"
);

pendingOtpEmail = "";
pendingOtpMode = "";


                setPasswordForm.reset();

                setHidden(setPasswordBox, true);

                showMessage(
                    "Password created successfully. Opening your dashboard..."
                );

                await showDashboard(data.user);

            } catch (error) {

                console.error("Password setup error:", error);

                showMessage(
                    error.message ||
                    "Unable to set your password. Please try again.",
                    true
                );

            }

        }
    );

}



// 9. RESEND OTP

if (resendOtpBtn) {

    resendOtpBtn.addEventListener(
        "click",
        async function () {

            if (!pendingOtpEmail) {

                showMessage(
                    "Please start registration or password setup again.",
                    true
                );

                return;
            }


            try {

                showMessage("Sending a new OTP...");


                const { error } =
                    await supabaseClient.auth.signInWithOtp({

                        email: pendingOtpEmail,

                        options: {
                            shouldCreateUser:
                                pendingOtpMode === "register"
                        }

                    });


                if (error) throw error;


                if (otpInput) {
                    otpInput.value = "";
                }

                showMessage(
                    "A new verification code has been sent to your email."
                );


            } catch (error) {

                console.error("Resend OTP error:", error);

                showMessage(
                    error.message ||
                    "Unable to resend OTP. Please try again.",
                    true
                );

            }

        }
    );

}



// 10. BACK TO REGISTRATION / LOGIN

if (backToAuthBtn) {

    backToAuthBtn.addEventListener(
        "click",
        function () {

            setHidden(otpBox, true);
            setHidden(setPasswordBox, true);


            if (pendingOtpMode === "register") {

                setHidden(registerBox, false);
                setHidden(loginBox, true);

            } else {

                setHidden(registerBox, true);
                setHidden(loginBox, false);

            }


            if (otpInput) {
                otpInput.value = "";
            }


            pendingOtpEmail = "";
            pendingOtpMode = "";

            isSettingPassword = false;

            showMessage("");

        }
    );

}



// 11. SAVE STUDENT PROFILE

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


// 12. CHECK ADMIN ROLE

async function checkAdminRole(user) {

    currentAdminRole = null;
    isAdminUser = false;


    const { data, error } = await supabaseClient
        .from("admin_users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();


    if (error) {

        console.error(
            "Admin role checking error:",
            error.message
        );

        throw error;
    }


    if (data) {

        currentAdminRole = data.role;
        isAdminUser = true;

        console.log("Admin detected:", currentAdminRole);

    } else {

        console.log("Regular student account detected.");

    }

}


// 13. ADMIN OVERVIEW

async function loadAdminOverview() {

    try {

        const {
            count: studentCount,
            error: studentError
        } = await supabaseClient
            .from("profiles")
            .select("*", {
                count: "exact",
                head: true
            });


        if (studentError) {
            throw studentError;
        }


        const {
            count: eventCount,
            error: eventError
        } = await supabaseClient
            .from("events")
            .select("*", {
                count: "exact",
                head: true
            });


        if (eventError) {
            throw eventError;
        }


        if (adminStudentCount) {
            adminStudentCount.textContent = studentCount ?? 0;
        }

        if (adminEventCount) {
            adminEventCount.textContent = eventCount ?? 0;
        }


    } catch (error) {

        console.error("Admin overview error:", error);

        if (adminStudentCount) {
            adminStudentCount.textContent = "Error";
        }

        if (adminEventCount) {
            adminEventCount.textContent = "Error";
        }

    }

}


// 14. ADMIN STUDENT MANAGEMENT

async function loadAdminStudents() {

    if (!adminStudentsContainer) return;


    adminStudentsContainer.textContent =
        "Loading students...";


    try {

        const { data, error } = await supabaseClient
            .from("profiles")
            .select(`
                full_name,
                email,
                mobile,
                admission_number,
                branch,
                study_year
            `)
            .order("full_name", {
                ascending: true
            });


        if (error) {
            throw error;
        }


        if (!data || data.length === 0) {

            adminStudentsContainer.textContent =
                "No registered students found.";

            return;
        }


        adminStudentsContainer.innerHTML = "";


        data.forEach(student => {

            const studentCard =
                document.createElement("div");

            studentCard.className = "dashboard-shortcut";


            const title =
                document.createElement("h3");

            title.textContent =
                student.full_name || "Unnamed Student";


            const details =
                document.createElement("p");

            details.textContent =
                `Email: ${student.email || "N/A"} | ` +
                `Mobile: ${student.mobile || "N/A"} | ` +
                `Admission No.: ${student.admission_number || "N/A"} | ` +
                `Branch: ${student.branch || "N/A"} | ` +
                `Year: ${student.study_year || "N/A"}`;


            studentCard.append(title, details);

            adminStudentsContainer.appendChild(studentCard);

        });


    } catch (error) {

        console.error("Admin student loading error:", error);

        adminStudentsContainer.textContent =
            "Unable to load students. Check admin permissions.";

    }

}


// 15. ADMIN EVENT MANAGEMENT

async function loadAdminEvents() {

    if (!adminEventsContainer) return;


    adminEventsContainer.textContent =
        "Loading events...";


    try {

        const { data, error } = await supabaseClient
            .from("events")
            .select(`
                id,
                title,
                organiser,
                description,
                branch,
                study_year,
                venue,
                start_at,
                end_at,
                registration_deadline,
                registration_url,
                
                status
            `)
            .order("start_at", {
                ascending: true
            });


        if (error) {
            throw error;
        }


        if (!data || data.length === 0) {

            adminEventsContainer.textContent =
                "No events found.";

            return;
        }


        adminEventsContainer.innerHTML = "";


      data.forEach(event => {

    const eventCard = document.createElement("div");

    eventCard.className = "dashboard-shortcut";


    const title = document.createElement("h3");

    title.textContent = event.title || "Untitled Event";


    const details = document.createElement("p");

    details.textContent =
        `Venue: ${event.venue || "N/A"} | ` +
        `Branch: ${event.branch || "All"} | ` +
        `Year: ${event.study_year || "All"} | ` +
        `Start: ${formatDate(event.start_at)} | ` +
        `Status: ${event.status || "N/A"}`;


    const deadline = document.createElement("p");

    deadline.textContent =
        `Registration deadline: ${formatDate(event.registration_deadline)}`;

    const editButton = document.createElement("button");
    
editButton.textContent = "Edit Event";
editButton.type = "button";
editButton.style.marginRight = "10px";

editButton.addEventListener("click", () => {

    editingEventId = event.id;

    getElement("adminEventTitle").value =
        event.title || "";

    getElement("adminEventOrganiser").value =
        event.organiser || "";

    getElement("adminEventDescription").value =
        event.description || "";

    getElement("adminEventBranch").value =
        event.branch || "All";

    getElement("adminEventYear").value =
        event.study_year || "All";

    getElement("adminEventVenue").value =
        event.venue || "";

    const toLocalDateTime = (value) => {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        date.setMinutes(
            date.getMinutes() - date.getTimezoneOffset()
        );

        return date.toISOString().slice(0, 16);
    };

    getElement("adminEventStart").value =
        toLocalDateTime(event.start_at);

    getElement("adminEventEnd").value =
        toLocalDateTime(event.end_at);

    getElement("adminEventDeadline").value =
        toLocalDateTime(event.registration_deadline);

    getElement("adminEventUrl").value =
        event.registration_url || "";

    adminEventFormHeading.textContent = "Edit Event";

    adminEventSubmitButton.textContent = "Update Event";

    cancelEditEventButton.hidden = false;

    adminEventForm.scrollIntoView({
        behavior: "smooth"
    });

});
    const deleteButton = document.createElement("button");

    deleteButton.textContent = "Delete Event";

    deleteButton.type = "button";


    deleteButton.addEventListener("click", async () => {

        const confirmed = confirm(
            `Are you sure you want to delete "${event.title}"?`
        );

        if (!confirmed) return;


        deleteButton.disabled = true;

        deleteButton.textContent = "Deleting...";


        const { error } = await supabaseClient
            .from("events")
            .delete()
            .eq("id", event.id);


        if (error) {

            console.error("Event deletion error:", error);

            alert("Unable to delete event: " + error.message);

            deleteButton.disabled = false;

            deleteButton.textContent = "Delete Event";

            return;

        }


        alert("Event deleted successfully!");

        loadAdminEvents();

        loadAdminOverview();

    });


    eventCard.append(
        title,
        details,
        deadline,
        editButton,
        deleteButton
    );


    adminEventsContainer.appendChild(eventCard);

});  


    } catch (error) {

        console.error("Admin event loading error:", error);

        adminEventsContainer.textContent =
            "Unable to load events. Check admin permissions.";

    }

}


// 16. ADD NEW EVENT

const adminEventForm =
    getElement("adminEventForm");



   let editingEventId = null;

const adminEventFormHeading =
    getElement("adminEventFormHeading");

const adminEventSubmitButton =
    getElement("adminEventSubmitButton");

const cancelEditEventButton =
    getElement("cancelEditEventButton");
    if (adminEventForm) {

    if (cancelEditEventButton) {

        cancelEditEventButton.addEventListener("click", () => {

            editingEventId = null;

            adminEventForm.reset();

            adminEventFormHeading.textContent = "Add New Event";

            adminEventSubmitButton.textContent = "Add Event";

            cancelEditEventButton.hidden = true;

        });

    }
       adminEventForm.addEventListener(
         "submit",
        async function (event) {

            event.preventDefault();


            if (!isAdminUser) {

                alert("You do not have permission to add events.");

                return;
            }


            const submitButton =
                adminEventForm.querySelector(
                    'button[type="submit"]'
                );


            if (submitButton) {

                submitButton.disabled = true;

                submitButton.textContent = "Adding Event...";

            }


            try {

                const startValue =
                    getElement("adminEventStart")?.value;

                const endValue =
                    getElement("adminEventEnd")?.value;

                const deadlineValue =
                    getElement("adminEventDeadline")?.value;


                if (!startValue) {

                    throw new Error(
                        "Please select the event start date and time."
                    );

                }


                const startDate = new Date(startValue);

                if (Number.isNaN(startDate.getTime())) {

                    throw new Error(
                        "Please enter a valid event start date."
                    );

                }


                const eventData = {

                    title:
                        getElement("adminEventTitle")?.value.trim(),
                    organiser:
    getElement("adminEventOrganiser")?.value.trim(),
                    description:
                        getElement("adminEventDescription")?.value.trim() || null,

                    branch:
                        getElement("adminEventBranch")?.value.trim() || "All",

                    study_year:
                        getElement("adminEventYear")?.value.trim() || "All",

                    venue:
                        getElement("adminEventVenue")?.value.trim(),

                    start_at:
                        startDate.toISOString(),

                    end_at:
                        endValue
                            ? new Date(endValue).toISOString()
                            : null,

                    registration_deadline:
                        deadlineValue
                            ? new Date(deadlineValue).toISOString()
                            : null,

                    registration_url:
                        getElement("adminEventUrl")?.value.trim() || null

                };


                if (!eventData.title || !eventData.venue) {

                    throw new Error(
                        "Event title and venue are required."
                    );

                }


                if (
                    eventData.end_at &&
                    (
                        Number.isNaN(new Date(eventData.end_at).getTime()) ||
                        new Date(eventData.end_at) <= startDate
                    )
                ) {

                    throw new Error(
                        "Event end time must be after its start time."
                    );

                }


                if (
                    eventData.registration_deadline &&
                    Number.isNaN(
                        new Date(eventData.registration_deadline).getTime()
                    )
                ) {

                    throw new Error(
                        "Please enter a valid registration deadline."
                    );

                }


                if (
                    eventData.registration_url &&
                    !safeRegistrationURL(eventData.registration_url)
                ) {

                    throw new Error(
                        "Please enter a valid HTTP or HTTPS registration URL."
                    );

                }


                let error;

if (editingEventId !== null) {

    const result = await supabaseClient
        .from("events")
        .update(eventData)
        .eq("id", editingEventId);

    error = result.error;

} else {

    const result = await supabaseClient
        .from("events")
        .insert([eventData]);

    error = result.error;

}

if (error) {
    throw error;
}


                if (error) {
                    throw error;
                }


                alert(
    editingEventId !== null
        ? "Event updated successfully!"
        : "Event added successfully!"
);


                adminEventForm.reset();
                 editingEventId = null;

adminEventFormHeading.textContent = "Add New Event";

adminEventSubmitButton.textContent = "Add Event";

cancelEditEventButton.hidden = true;

                await loadAdminEvents();

                await loadAdminOverview();


            } catch (error) {

                console.error("Add event error:", error);

                alert(
                    error.message || "Unable to add event."
                );


            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    submitButton.textContent = "Add Event";

                }

            }

        }
    );

} else {

    console.warn(
        "Admin event form not found. Add Event functionality is unavailable until the form is added to index.html."
    );

}


// 17. FETCH STUDENT PROFILE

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


// 18. DISPLAY STUDENT PROFILE

function displayStudentProfile(profile) {
        // UPDATE STUDENT PROFILE INITIALS

    const firstNameInitial =
        (profile.full_name || "U").trim().charAt(0).toUpperCase();

    const topbarInitial =
        document.querySelector(".topbar-profile span");

    const profileCardInitial =
        document.querySelector(".profile-card .profile-icon");

    if (topbarInitial) {
        topbarInitial.textContent = firstNameInitial;
    }

    if (profileCardInitial) {
        profileCardInitial.textContent = firstNameInitial;
    }
    if (studentWelcome) {

        studentWelcome.textContent =
            `Welcome, ${profile.full_name || "Student"}!`;

    }


    if (!studentDetails) return;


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


// 19. FETCH AND DISPLAY EVENTS

async function loadEvents(profile) {

    if (!eventsContainer || !remindersContainer) return;


    eventsContainer.textContent = "Loading events...";

    remindersContainer.textContent = "Loading reminders...";


    const { data: events, error } = await supabaseClient
        .from("events")
        .select("*")
        .order("start_at", {
            ascending: true
        });


    if (error) {

        console.error("Event loading error:", error);

        eventsContainer.textContent =
            "Unable to load events. Please try again later.";

        remindersContainer.textContent =
            "Reminders are currently unavailable.";

        return;
    }


    const now = new Date();


    const relevantEvents = (events || []).filter(event => {

    const eventDate = new Date(event.start_at);

    const eventEndDate = event.end_at
        ? new Date(event.end_at)
        : eventDate;

    const branchMatches =
        !event.branch ||
        event.branch.toLowerCase() === "all" ||
        event.branch === profile.branch;

    const yearMatches =
        !event.study_year ||
        String(event.study_year).toLowerCase() === "all" ||
        String(event.study_year) === String(profile.study_year);

    return (
        !Number.isNaN(eventDate.getTime()) &&
        !Number.isNaN(eventEndDate.getTime()) &&
        eventEndDate >= now &&
        branchMatches &&
        yearMatches
    );

});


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

        const deadline = event.registration_deadline
            ? new Date(event.registration_deadline)
            : null;


        const deadlineValid =
            deadline &&
            !Number.isNaN(deadline.getTime());


        const registrationOpen =
            !deadlineValid || deadline >= now;


        const registrationURL =
            safeRegistrationURL(event.registration_url);


        const eventDateLabel =
            event.event_code === "EVT020"
                ? "8–9 April 2027 (Time: To Be Announced)"
                : formatDate(event.start_at);


        eventHTML += `

            <article class="event-card">

                <h4>${escapeHTML(event.title)}</h4>

                <p>
                    ${escapeHTML(
                        event.description || "No description available."
                    )}
                </p>

                <p>
                    <strong>Venue:</strong>
                    ${escapeHTML(event.venue)}
                </p>

                <p>
                    <strong>Event Date:</strong>
                    ${escapeHTML(eventDateLabel)}
                </p>

                <p>
                    <strong>Registration Deadline:</strong>
                    ${
                        deadlineValid
                            ? escapeHTML(formatDate(event.registration_deadline))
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


        if (deadlineValid && deadline >= now) {

            reminderHTML += `

                <div class="reminder-card">

                    <h4>${escapeHTML(event.title)}</h4>

                    <p>
                        Registration deadline:
                        ${escapeHTML(formatDate(event.registration_deadline))}
                    </p>

                </div>

            `;

        }

    });


    eventsContainer.innerHTML = eventHTML;


    // EVENT DETAILS BUTTONS

    const viewEventButtons =
        eventsContainer.querySelectorAll(".view-event-btn");


    viewEventButtons.forEach(button => {

        button.addEventListener("click", function () {

            const selectedEvent = relevantEvents.find(
                event =>
                    String(event.id) === this.dataset.eventId
            );


            if (!selectedEvent) return;


            const detailTitle = getElement("detailEventTitle");
            const detailDescription = getElement("detailEventDescription");
            const detailDate = getElement("detailEventDate");
            const detailVenue = getElement("detailEventVenue");
            const detailOrganiser = getElement("detailEventOrganiser");


            if (detailTitle) {
                detailTitle.textContent =
                    selectedEvent.title || "Untitled Event";
            }

            if (detailDescription) {
                detailDescription.textContent =
                    selectedEvent.description || "No description available.";
            }

            if (detailDate) {
                detailDate.textContent =
                    formatDate(selectedEvent.start_at);
            }

            if (detailVenue) {
                detailVenue.textContent =
                    selectedEvent.venue || "Not specified";
            }

            if (detailOrganiser) {
                detailOrganiser.textContent =
                    selectedEvent.organiser || "Not specified";
            }


            setHidden(eventDetailsModal, false);

        });

    });


    remindersContainer.innerHTML =
        reminderHTML ||
        "<p>No upcoming registration deadlines.</p>";

}


// 20. STUDENT DASHBOARD NAVIGATION

const navLinks =
    document.querySelectorAll(".nav-link");


function showPage(page) {

    setHidden(dashboardHome, false);

    setHidden(
        dashboardBanner,
        page !== "dashboardHome"
    );

    setHidden(
        dashboardOverview,
        page !== "dashboardHome"
    );

    setHidden(
        profileSection,
        page !== "profileSection"
    );

    setHidden(
        eventsSection,
        page !== "eventsSection"
    );

    setHidden(
        remindersSection,
        page !== "remindersSection"
    );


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

        const page =
            this.getAttribute("href").substring(1);

        showPage(page);

    });

});


// 21. ADMIN DASHBOARD NAVIGATION

const adminNavLinks =
    document.querySelectorAll(".admin-nav-link");


function showAdminPage(page) {

    const adminPages = [
        "adminOverview",
        "adminStudents",
        "adminEvents"
    ];


    adminPages.forEach(pageId => {

        const pageElement = getElement(pageId);

        if (pageElement) {

            pageElement.hidden =
                pageId !== page;

        }

    });


    adminNavLinks.forEach(link => {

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


adminNavLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const page =
            this.getAttribute("href").substring(1);

        showAdminPage(page);

    });

});


// 22. DASHBOARD SHORTCUT NAVIGATION

const shortcutLinks =
    document.querySelectorAll(".dashboard-shortcut[href]");


shortcutLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const page =
            this.getAttribute("href").substring(1);

        showPage(page);

    });

});


// 23. SHOW DASHBOARD AFTER LOGIN

async function showDashboard(user) {

    if (!user) return;


    if (handledSessionUserId === user.id) {
        return;
    }


    handledSessionUserId = user.id;


    try {

        setHidden(registrationSection, true);

        setHidden(dashboard, false);


        // CHECK ADMIN ROLE

        await checkAdminRole(user);


        // ADMIN DASHBOARD

        if (isAdminUser) {

            setHidden(adminDashboard, false);
            setHidden(adminMenuLabel, false);
            setHidden(adminNavigation, false);


            setHidden(dashboardBanner, true);
            setHidden(dashboardOverview, true);

            setHidden(profileSection, true);
            setHidden(eventsSection, true);
            setHidden(remindersSection, true);


            if (studentWelcome) {

                studentWelcome.textContent =
                    `Welcome to UniVerse, ${currentAdminRole}!`;

            }


            const topbarProfile =
                document.querySelector(".topbar-profile p");

            if (topbarProfile) {

                topbarProfile.textContent =
                    currentAdminRole.toUpperCase();

            }


            await loadAdminOverview();

            await loadAdminStudents();

            await loadAdminEvents();


            showAdminPage("adminOverview");


            console.log("Admin dashboard loaded successfully.");

            return;

        }


        // REGULAR STUDENT DASHBOARD

        setHidden(adminDashboard, true);
        setHidden(adminMenuLabel, true);
        setHidden(adminNavigation, true);


        await saveStudentProfile(user);


        const profile = await getStudentProfile(user);


        if (!profile) {

            setHidden(dashboard, true);

            setHidden(registrationSection, false);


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


        showPage("dashboardHome");


        console.log("Student dashboard loaded successfully.");


    } catch (error) {

        console.error("Dashboard error:", error);


        setHidden(dashboard, true);

        setHidden(registrationSection, false);


        showMessage(
            error.message || "Unable to load your dashboard.",
            true
        );


        handledSessionUserId = null;

    }

}


//24. Authentication
supabaseClient.auth.onAuthStateChange(
    function (event, session) {

        if (session?.user) {

            // Do not open dashboard while password setup is active
            if (isSettingPassword) {
                return;
            }

            setTimeout(() => {
                showDashboard(session.user);
            }, 0);

        } else {

            handledSessionUserId = null;

            currentProfile = null;
            currentAdminRole = null;
            isAdminUser = false;


            setHidden(adminDashboard, true);
            setHidden(adminMenuLabel, true);
            setHidden(adminNavigation, true);

            setHidden(dashboard, true);

            setHidden(registrationSection, false);

        }

    }
);



// 25. CHECK EXISTING SESSION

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

        const passwordSetupPending =
            localStorage.getItem(
                "universe_password_setup_pending"
            ) === "true";

        if (passwordSetupPending) {

            isSettingPassword = true;

            setHidden(registrationSection, false);
            setHidden(registerBox, true);
            setHidden(loginBox, true);
            setHidden(otpBox, true);
            setHidden(setPasswordBox, false);

            const passwordSetupEmail =
                getElement("passwordSetupEmail");

            if (passwordSetupEmail) {
                passwordSetupEmail.value =
                    session.user.email || "";
            }

            showMessage(
                "Please create your password to continue."
            );

            return;
        }

        await showDashboard(session.user);
    }
}



 // 26. LOGOUT

if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        async function () {

            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out...";

            try {

                const { error } =
                    await supabaseClient.auth.signOut();

                if (error) throw error;

                currentProfile = null;
                currentAdminRole = null;
                isAdminUser = false;
                handledSessionUserId = null;

                pendingOtpEmail = "";
                pendingOtpMode = "";
                isSettingPassword = false;
                localStorage.removeItem(
    "universe_password_setup_pending"
);
                setHidden(adminDashboard, true);
                setHidden(adminMenuLabel, true);
                setHidden(adminNavigation, true);

                setHidden(dashboard, true);
                setHidden(registrationSection, false);

                setHidden(otpBox, true);
                setHidden(setPasswordBox, true);

                setHidden(registerBox, false);
                setHidden(loginBox, true);

                registrationForm?.reset();
                loginForm?.reset();
                otpForm?.reset();
                setPasswordForm?.reset();

                showMessage(
                    "You have successfully logged out."
                );

            } catch (error) {

                console.error("Logout error:", error);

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

}



// 27. CLOSE EVENT DETAILS POPUP

if (closeEventModal && eventDetailsModal) {

    closeEventModal.addEventListener("click", function () {

        eventDetailsModal.hidden = true;

    });


    eventDetailsModal.addEventListener(
        "click",
        function (event) {

            if (event.target === eventDetailsModal) {

                eventDetailsModal.hidden = true;

            }

        }
    );

}


// 28. START APPLICATION

checkExistingSession();

console.log("UniVerse application initialized successfully.");
