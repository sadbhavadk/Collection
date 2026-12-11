
const SUPABASE_URL = "https://vcvaaeqbqttydublitkw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_aKDwdeASsSEAQs46UWW5qw_oPqieA1x";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// Get the page elements
const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");

const authMessage = document.getElementById("auth-message");
const logoutButton = document.getElementById("logout-button");

// Switch between login and signup
loginTab.addEventListener("click", () => {
    loginForm.hidden = false;
    signupForm.hidden = true;

    loginTab.classList.add("selected");
    signupTab.classList.remove("selected");

    authMessage.textContent = "";
});

signupTab.addEventListener("click", () => {
    loginForm.hidden = true;
    signupForm.hidden = false;

    signupTab.classList.add("selected");
    loginTab.classList.remove("selected");

    authMessage.textContent = "";
});

// Create account
signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    authMessage.textContent = "Creating your account...";

    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            emailRedirectTo: window.location.origin
        }
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    if (data.session) {
        authMessage.textContent = "Account created successfully!";
    } else {
        authMessage.textContent =
            "Account created! Please check your email to confirm your account.";
    }
});

// Log in
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    authMessage.textContent = "Logging in...";

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        authMessage.textContent = error.message;
    }
});

// Log out
logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
    }
});

// Update the screen based on login status
function updateScreen(session) {
    if (session) {
        authView.hidden = true;
        appView.hidden = false;

        document.getElementById("user-email").textContent =
            session.user.email;
    } else {
        authView.hidden = false;
        appView.hidden = true;
    }
}

// Check existing login and listen for authentication changes
supabaseClient.auth.onAuthStateChange((event, session) => {
    updateScreen(session);
});

console.log("Collection authentication is ready!");
