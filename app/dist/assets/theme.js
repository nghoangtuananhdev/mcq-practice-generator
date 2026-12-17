// Runs before CSS to avoid flashing the wrong theme on page load.
try {
  document.documentElement.dataset.theme =
    localStorage.getItem("mcq-practice.theme") === "dark" ? "dark" : "light";
} catch {
  document.documentElement.dataset.theme = "light";
}
