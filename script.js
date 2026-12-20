
const SUPABASE_URL = "https://abjbfezftjzsgdgrjmyd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_BtPQeuGDDWu_siUv2eW9-w_WYQxcluR";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("UniVerse connected to Supabase!");

const registrationForm = document.getElementById("registrationForm");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");

let studentDetails = {};

registrationForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    studentDetails = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        mobile: document.getElementById("mobile").value.trim(),
        branch: document.getElementById("branch").value,
        year: document.getElementById("year").value
    };

    const { error } = await supabaseClient.auth.signInWithOtp({
        email: studentDetails.email,
        options: {
            shouldCreateUser: true
        }
    });

    const message = document.getElementById("authMessage");

    if (error) {
        message.textContent = "Error: " + error.message;
        return;
    }

    document.getElementById("otpSection").hidden = false;
    message.textContent = "OTP request sent. Check your email.";
});

verifyOtpBtn.addEventListener("click", async function () {
    const otp = document.getElementById("otp").value.trim();
    const message = document.getElementById("authMessage");

    if (!/^\d{6}$/.test(otp)) {
        message.textContent = "Please enter a valid 6-digit OTP.";
        return;
    }

    const { data, error } = await supabaseClient.auth.verifyOtp({
        email: studentDetails.email,
        token: otp,
        type: "email"
    });

    if (error) {
        message.textContent = "Verification failed: " + error.message;
        return;
    }

    const user = data.user;

    const { error: profileError } = await supabaseClient
        .from("profiles")
        .upsert({
            id: user.id,
            full_name: studentDetails.name,
            branch: studentDetails.branch,
            study_year: studentDetails.year,
            mobile: studentDetails.mobile,
            email: studentDetails.email
        });

    if (profileError) {
        message.textContent = "Profile saving failed: " + profileError.message;
        return;
    }

    document.getElementById("registrationSection").hidden = true;
    document.getElementById("dashboard").hidden = false;

    document.getElementById("studentWelcome").textContent =
        "Welcome, " + studentDetails.name + "!";

    document.getElementById("studentDetails").textContent =
        studentDetails.branch + " | Year " + studentDetails.year;
loadEvents();
    message.textContent = "Registration successful!";
});

// LOAD UPCOMING EVENTS


// LOAD UPCOMING EVENTS

async function loadEvents() {

    const eventsContainer = document.getElementById("eventsContainer");
    const remindersContainer = document.getElementById("remindersContainer");

    eventsContainer.innerHTML = "Loading events...";
    remindersContainer.innerHTML = "";

    const { data, error } = await supabaseClient
        .from("events")
        .select("*")
        .order("start_at", { ascending: true });

    if (error) {
        eventsContainer.textContent = "Unable to load events.";
        console.error("Events error:", error.message);
        return;
    }

    if (!data || data.length === 0) {
        eventsContainer.innerHTML =
            "<p>No upcoming events available right now. Check back soon!</p>";

        remindersContainer.textContent =
            "No upcoming registration deadlines.";

        return;
    }

    // DISPLAY EVENT CARDS

    eventsContainer.innerHTML = "";

    data.forEach(event => {

        const eventCard = document.createElement("div");

        eventCard.className = "event-card";

        const title = document.createElement("h3");
        title.textContent = event.title;

        const description = document.createElement("p");
        description.textContent = event.description || "";

        const venue = document.createElement("p");
        venue.textContent = "Venue: " + event.venue;

        const date = document.createElement("p");
        date.textContent =
            "Date: " + new Date(event.start_at).toLocaleString();

        const deadline = document.createElement("p");
        deadline.textContent =
            "Registration Deadline: " +
            (event.registration_deadline
                ? new Date(event.registration_deadline).toLocaleString()
                : "Not specified");

        eventCard.appendChild(title);
        eventCard.appendChild(description);
        eventCard.appendChild(venue);
        eventCard.appendChild(date);
        eventCard.appendChild(deadline);

        eventsContainer.appendChild(eventCard);

    });

    // DISPLAY REGISTRATION DEADLINE REMINDERS

    const upcomingDeadlines = data.filter(event => {
        return event.registration_deadline &&
            new Date(event.registration_deadline) > new Date();
    });

    if (upcomingDeadlines.length === 0) {

        remindersContainer.textContent =
            "No upcoming registration deadlines.";

    } else {

        upcomingDeadlines.forEach(event => {

            const reminder = document.createElement("div");

            reminder.className = "reminder-card";

            reminder.textContent =
                event.title + " — Register before " +
                new Date(event.registration_deadline).toLocaleString();

            remindersContainer.appendChild(reminder);

        });

    }

}
