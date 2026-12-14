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

// Initialise the colour layers before attaching image fallbacks to all copies.
setupToolbox(document.querySelector(".tool-reveal"));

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

function setupToolbox(card) {
    if (!card || !card.animate) return;
    const toggle = card.querySelector(".tool-toggle");
    const promptButton = document.querySelector(".tool-prompt");
    const tools = card.querySelector(".tool-list");
    const mark = document.getElementById("andrew-mark");

    // Both palettes share the same moving logo, with opposite colours inside it.
    const normal = document.createElement("div");
    normal.className = "tool-palette is-front";
    const logo = tools.cloneNode(true);
    logo.classList.add("logo-layer", "full-colour");
    logo.setAttribute("aria-hidden", "true");
    normal.append(tools, logo);

    const inverse = normal.cloneNode(true);
    inverse.className = "tool-palette inverse";
    inverse.setAttribute("aria-hidden", "true");
    inverse.firstElementChild.classList.add("full-colour");
    inverse.lastElementChild.classList.remove("full-colour");
    card.prepend(normal, inverse);
    toggle.hidden = false;
    promptButton.hidden = false;

    let frame = 0;
    let x, y;
    let inverted = false;
    let spread;
    let holding = false;
    let releaseTimer;

    function showAt(clientX, clientY) {
        x = clientX;
        y = clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const bounds = card.getBoundingClientRect();
            // Fit the original 963 × 738 mark to the current grid.
            const width = Math.min(320, Math.max(172, bounds.width * 0.26), bounds.width * 0.62);
            mark.setAttribute("transform", "translate(" + (x - bounds.left) + " " +
                (y - bounds.top) + ") scale(" + width / 963 + ")");
            card.classList.add("is-active");
        });
    }

    function hide() {
        cancelAnimationFrame(frame);
        frame = 0;
        card.classList.remove("is-active");
        if (holding) {
            clearTimeout(releaseTimer);
            holding = false;
            spread.cancel();
            setFront(inverted);
        }
    }

    window.addEventListener("resize", hide);
    window.addEventListener("scroll", hide, { passive: true });

    const noHover = window.matchMedia("(hover: none)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function isTouch(event) {
        return event.pointerType === "touch" || (event.pointerType !== "mouse" && noHover.matches);
    }

    function track(event) {
        if (!event.isPrimary || isTouch(event)) return;
        showAt(event.clientX, event.clientY);
    }

    function setFront(useInverse) {
        normal.classList.toggle("is-front", !useInverse);
        inverse.classList.toggle("is-front", useInverse);
    }

    function revealAt(clientX, clientY, temporary = false) {
        if (temporary || holding) hide();
        spread?.cancel();
        if (temporary) {
            if (inverted) return;
            holding = true;
        } else {
            inverted = !inverted;
            toggle.setAttribute("aria-pressed", String(inverted));
            promptButton.setAttribute("aria-pressed", String(inverted));
        }
        const useInverse = temporary || inverted;
        setFront(useInverse);

        const bounds = card.getBoundingClientRect();
        const left = clientX - bounds.left;
        const top = clientY - bounds.top;
        const origin = " at " + left + "px " + top + "px)";
        const reach = Math.hypot(Math.max(left, bounds.width - left),
            Math.max(top, bounds.height - top));
        spread = (useInverse ? inverse : normal).animate([
            { clipPath: "circle(0px" + origin },
            { clipPath: "circle(" + Math.ceil(reach) + "px" + origin }
        ], {
            duration: reducedMotion.matches ? 320 : 1120,
            easing: "cubic-bezier(.35, .1, .25, 1)",
            fill: temporary ? "both" : "none"
        });
    }

    function release(event) {
        if (!event.isPrimary || !holding) return;
        // Keep even a quick tap visible before the circle recedes.
        const delay = Math.max(0, 220 - spread.currentTime);
        releaseTimer = setTimeout(() => {
            spread.reverse();
            spread.onfinish = hide;
        }, delay);
    }

    // A touchscreen can keep :hover active until the next tap.
    let feedbackTimer;
    promptButton.addEventListener("pointerenter", (event) => {
        promptButton.classList.toggle("touch-input", isTouch(event));
    });
    promptButton.addEventListener("click", () => {
        if (promptButton.classList.contains("touch-input")) {
            clearTimeout(feedbackTimer);
            promptButton.classList.add("tap-feedback");
            feedbackTimer = setTimeout(() => promptButton.classList.remove("tap-feedback"), 1000);
        }
        const button = promptButton.getBoundingClientRect();
        revealAt(button.left + button.width / 2, card.getBoundingClientRect().top);
    });

    toggle.addEventListener("pointerenter", track);
    toggle.addEventListener("pointerdown", (event) => {
        if (event.isPrimary && event.button === 0) {
            revealAt(event.clientX, event.clientY, isTouch(event));
        }
    });
    toggle.addEventListener("pointermove", track);
    toggle.addEventListener("pointerup", release);
    toggle.addEventListener("pointerleave", (event) => {
        if (!isTouch(event)) hide();
    });
    toggle.addEventListener("pointercancel", hide);
    toggle.addEventListener("blur", hide);
    window.addEventListener("blur", hide);

    let selected = 0;
    function highlightTool() {
        const tile = tools.children[selected].getBoundingClientRect();
        showAt(tile.left + tile.width / 2, tile.top + tile.height / 2);
    }

    toggle.addEventListener("focus", () => {
        if (toggle.matches(":focus-visible")) highlightTool();
    });
    // Pointer presses start immediately. Native button activation handles the keyboard.
    toggle.addEventListener("click", (event) => {
        if (event.detail !== 0 || event.pointerType) return;
        if (!card.classList.contains("is-active")) highlightTool();
        revealAt(x, y);
    });
    toggle.addEventListener("keydown", (event) => {
        if (event.key === "Escape") return hide();
        const columns = getComputedStyle(tools).gridTemplateColumns.split(" ").length;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
        if (!step) return;
        event.preventDefault();
        selected = Math.max(0, Math.min(tools.children.length - 1, selected + step));
        highlightTool();
    });
}
