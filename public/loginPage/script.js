const loginForm = document.querySelector('.login-form');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const data = Object.fromEntries(formData);

    const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: data.username, password: data.password })
    });
    const result = await res.json();
    if (res.ok) {
        localStorage.setItem("token", result.token); // Armazena o token JWT
        localStorage.setItem("role", result.role);   // Armazena o papel do usuário
        window.location.href = "/dashboard"; // Redireciona para a página do dashboard
    } else {
        alert(result.error);
    }
});



