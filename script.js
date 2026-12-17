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
if (document.body.classList.contains("portfolio")) setupPressFeedback();

document.querySelectorAll("img").forEach((image) => {
    if (image.complete) {
        if (!image.naturalWidth) showImageFallback(image);
    } else {
        image.addEventListener("error", () => showImageFallback(image), { once: true });
    }
});

// [section-NAVIGATION, section 1]
const menuToggle = menu.querySelector("summary");
const menuLinks = menu.querySelector(".menu");
let menuCollapse;

// Keep <details> open until the last link has slid back to the button.
function closeMenu() {
    if (!menu.open || menuCollapse) return;
    if (!menu.animate) {
        menu.open = false;
        return;
    }

    const style = getComputedStyle(menu);
    const height = menu.getBoundingClientRect().height;
    menu.classList.add("is-closing");
    menuLinks.inert = true;
    queueLabel();

    menuCollapse = menu.animate([
        { height: height + "px" },
        { height: style.getPropertyValue("--bar-height").trim() }
    ], {
        duration: parseFloat(style.getPropertyValue("--menu-duration")),
        easing: "cubic-bezier(.65, 0, .9, .5)",
        fill: "forwards"
    });
    menuCollapse.onfinish = () => {
        menu.open = false;
        clearMenuCollapse();
    };
}

function clearMenuCollapse() {
    menuCollapse.onfinish = null;
    menuCollapse.cancel();
    menuCollapse = null;
    menu.classList.remove("is-closing");
    menuLinks.inert = false;
    queueLabel();
}

menuToggle.addEventListener("click", (event) => {
    if (!menu.open) return; // Keep native opening and keyboard activation.
    event.preventDefault();
    if (menuCollapse) clearMenuCollapse();
    else closeMenu();
});

document.addEventListener("click", (event) => {
    if (!menu.contains(event.target) || event.target.closest("a")) {
        closeMenu();
    }

    // [section-PROJECTS, section 3]
    // The summary toggles natively. Keep repository links independent.
    const card = event.target.closest(".project-card");
    if (card && !event.target.closest("summary, a")) {
        card.open = !card.open;
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
        closeMenu();
        menuToggle.focus();
    }
});

function setupPressFeedback() {
    let pressed;
    let started;
    let releaseTimer;

    function cancelPress() {
        clearTimeout(releaseTimer);
        pressed?.classList.remove("pressing");
        pressed = null;
    }

    function press(target) {
        // The closest control lets links inside an open card bounce independently.
        const control = target.closest("a, button, .navigation summary, .project-card");
        if (!control) return;
        cancelPress();
        pressed = control.closest(".tool-reveal, .projects-logo") || control;
        started = performance.now();
        pressed.classList.remove("rebounding");
        pressed.classList.add("pressing");
    }

    function release() {
        if (!pressed) return;
        // Finish the downstroke even on a quick tap.
        clearTimeout(releaseTimer);
        releaseTimer = setTimeout(() => {
            if (pressed.closest(".navigation:is(:not([open]), .is-closing) .menu")) {
                pressed.classList.remove("pressing");
            } else {
                pressed.classList.replace("pressing", "rebounding");
            }
            pressed = null;
        }, Math.max(0, 85 - (performance.now() - started)));
    }

    document.addEventListener("pointerdown", (event) => {
        if (event.isPrimary && event.button === 0) press(event.target);
    });
    document.addEventListener("pointerup", (event) => {
        if (event.isPrimary && event.button === 0) release();
    });
    document.addEventListener("pointercancel", cancelPress);
    window.addEventListener("blur", cancelPress);
    document.addEventListener("keydown", (event) => {
        if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "Enter" || (event.key === " " && event.target.matches("summary, button"))) {
            press(event.target);
        }
    });
    document.addEventListener("keyup", (event) => {
        if (event.key === "Enter" || event.key === " ") release();
    });

    function finishBounce(event) {
        if (event.animationName === "rebound") event.target.classList.remove("rebounding");
    }
    document.addEventListener("animationend", finishBounce);
    document.addEventListener("animationcancel", finishBounce);
}

function hoverText(target) {
    const link = target.closest("a");
    if (link) {
        if (link.matches(".git-link")) return "slither to github!";
        if (link.matches(".socials a")) return "connect on " + (link.querySelector("img")?.alt || link.textContent.trim());
        return link.dataset.hover;
    }

    if (target.closest(".navigation summary")) {
        return menu.open && !menuCollapse ? "compress −" : "expand +";
    }
    if (target.closest(".project-card")) {
        return target.closest("details").open ? "compress −" : "expand +";
    }
}

let pointer;
let labelFrame;

function hideLabel() {
    pointer = null;
    if (!label.hidden) label.hidden = true;
}

// Use the latest pointer position once per frame, even on high-polling mice.
function queueLabel() {
    if (pointer && !labelFrame) labelFrame = requestAnimationFrame(updateLabel);
}

function updateLabel() {
    labelFrame = null;
    if (!pointer) return;
    const { x, y } = pointer;
    const target = document.elementFromPoint(x, y);
    const text = target && hoverText(target);
    if (!text) return hideLabel();

    if (label.textContent !== text) label.textContent = text;
    if (label.hidden) label.hidden = false;
    const width = label.offsetWidth;
    const height = label.offsetHeight;
    const left = x + 20 + width < document.documentElement.clientWidth ? x + 20 : x - width - 20;
    const top = y + 20 + height < window.innerHeight ? y + 20 : y - height - 20;
    label.style.transform = `translate3d(${Math.max(8, left)}px, ${Math.max(8, top)}px, 0)`;
}

document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.target.matches(".tool-toggle")) return hideLabel();
    pointer = { x: event.clientX, y: event.clientY };
    queueLabel();
});

// Refresh the label even when the pointer stays still after a click.
document.addEventListener("toggle", queueLabel, true);
document.documentElement.addEventListener("pointerleave", hideLabel);
window.addEventListener("scroll", hideLabel);
window.addEventListener("blur", hideLabel);

// [section-TOOLBOX, section 4]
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
            if (!card.classList.contains("is-active")) card.classList.add("is-active");
        });
    }

    function hide() {
        cancelAnimationFrame(frame);
        frame = 0;
        card.classList.remove("is-active");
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

    function revealAt(clientX, clientY) {
        spread?.cancel();
        inverted = !inverted;
        toggle.setAttribute("aria-pressed", String(inverted));
        promptButton.setAttribute("aria-pressed", String(inverted));
        normal.classList.toggle("is-front", !inverted);
        inverse.classList.toggle("is-front", inverted);

        const bounds = card.getBoundingClientRect();
        const left = clientX - bounds.left;
        const top = clientY - bounds.top;
        const origin = " at " + left + "px " + top + "px)";
        const reach = Math.hypot(Math.max(left, bounds.width - left),
            Math.max(top, bounds.height - top));
        spread = (inverted ? inverse : normal).animate([
            { clipPath: "circle(0px" + origin },
            { clipPath: "circle(" + Math.ceil(reach) + "px" + origin }
        ], {
            duration: reducedMotion.matches ? 320 : 1120,
            easing: "cubic-bezier(.35, .1, .25, 1)"
        });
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

    // Wait for a native click on touch so scrolling across the card won't toggle it.
    let touchPress = false;
    toggle.addEventListener("pointerenter", track);
    toggle.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        touchPress = isTouch(event);
        if (touchPress) hide();
        else revealAt(event.clientX, event.clientY);
    });
    toggle.addEventListener("pointermove", track);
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
    toggle.addEventListener("click", (event) => {
        if (event.detail !== 0 || event.pointerType) {
            if (touchPress) revealAt(event.clientX, event.clientY);
            return;
        }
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
