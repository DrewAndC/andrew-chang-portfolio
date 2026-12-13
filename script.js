const menu = document.querySelector(".navigation");
const label = document.querySelector(".cursor-label");

function showImageFallback(image) {
    // Tool and project icons already have a visible name beside them.
    if (image.getAttribute("aria-hidden") === "true") {
        image.remove();
        return;
    }

    image.closest(".art, .portrait")?.classList.add("image-fallback");
    image.replaceWith(image.alt);
}

document.querySelectorAll("img").forEach((image) => {
    if (image.complete) {
        if (!image.naturalWidth) showImageFallback(image);
    } else {
        image.addEventListener("error", () => showImageFallback(image), { once: true });
    }
});

document.addEventListener("click", (event) => {
    if (!menu.contains(event.target) || event.target.closest("a")) {
        menu.open = false;
    }

    // The summary toggles natively. Keep repository links independent.
    const card = event.target.closest(".project-card");
    if (card && !event.target.closest("summary, a")) {
        card.open = !card.open;
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
    }
});

function hoverText(target) {
    const link = target.closest("a");
    if (link) {
        if (link.matches(".git-link")) return "slither to github!";
        if (link.matches(".socials a")) return "connect on " + (link.querySelector("img")?.alt || link.textContent.trim());
        return link.dataset.hover;
    }

    if (target.closest(".project-card, .navigation summary")) {
        return target.closest("details").open ? "compress −" : "expand +";
    }

    return target.closest(".tool-list li")?.dataset.hover;
}

let pointer;

function hideLabel() {
    pointer = null;
    label.hidden = true;
}

function updateLabel() {
    if (!pointer) return;
    const { x, y } = pointer;
    const target = document.elementFromPoint(x, y);
    const text = target && hoverText(target);
    if (!text) return hideLabel();

    if (label.textContent !== text) label.textContent = text;
    label.hidden = false;
    const left = x + 20 + label.offsetWidth < document.documentElement.clientWidth
        ? x + 20 : x - label.offsetWidth - 20;
    const top = y + 20 + label.offsetHeight < window.innerHeight
        ? y + 20 : y - label.offsetHeight - 20;
    label.style.left = Math.max(8, left) + "px";
    label.style.top = Math.max(8, top) + "px";
}

document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return hideLabel();
    pointer = { x: event.clientX, y: event.clientY };
    updateLabel();
});

// Refresh the label even when the pointer stays still after a click.
document.addEventListener("toggle", updateLabel, true);
document.documentElement.addEventListener("pointerleave", hideLabel);
window.addEventListener("scroll", hideLabel);
window.addEventListener("blur", hideLabel);
