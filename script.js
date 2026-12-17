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

document.addEventListener("click", (event) => {
    // [section-NAVIGATION, section 1]
    if (!menu.contains(event.target) || event.target.closest("a")) {
        menu.open = false;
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
        menu.open = false;
        menu.querySelector("summary").focus();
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
            if (pressed.closest(".navigation:not([open]) .menu")) {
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

    if (target.closest(".project-card, .navigation summary")) {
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
    if (!card) return;
    const toggle = card.querySelector(".tool-toggle");
    const promptButton = document.querySelector(".tool-prompt");
    // Keep one accessible list and reveal the other palette through the logo.
    const letters = document.querySelector("#letters");
    const tools = card.querySelector(".tool-list");
    const white = tools.cloneNode(true);
    white.classList.add("full-colour");
    white.setAttribute("aria-hidden", "true");
    card.append(white);
    tools.classList.add("front");
    toggle.hidden = promptButton.hidden = false;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const holdMs = 320;
    const ease = t => t * t * (3 - 2 * t);
    const clamp = t => Math.min(1, Math.max(0, t));
    const mix = (a, b, t) => a + (b - a) * t;
    let front = tools;
    let incoming = white;
    let frame = 0;
    let x, y, animation;

    function stamp(x, y, width, stroke) {
        letters.setAttribute("transform", `translate(${x} ${y}) scale(${width / 963})`);
        letters.setAttribute("stroke-width", stroke);
    }

    function stampWidth(box) {
        return Math.min(310, Math.max(160, box.width * .26), box.width * .62);
    }

    // The press animation scales the card, but the mask uses unscaled pixels.
    function cardPosition(clientX, clientY) {
        const box = card.getBoundingClientRect();
        const width = card.clientWidth;
        const height = card.clientHeight;
        return {
            width, height,
            x: clientX == null ? width / 2 : (clientX - box.left) * width / box.width,
            y: clientY == null ? height / 2 : (clientY - box.top) * height / box.height
        };
    }

    function showAt(clientX, clientY) {
        x = clientX;
        y = clientY;
        if (frame || animation) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const point = cardPosition(x, y);
            stamp(point.x, point.y, stampWidth(point), 0);
            incoming.classList.add("filling");
            card.classList.add("is-active");
        });
    }

    function hide() {
        cancelAnimationFrame(frame);
        frame = 0;
        card.classList.remove("is-active");
        if (!animation) incoming.classList.remove("filling");
    }

    function finish() {
        if (animation.forward) {
            front.classList.remove("front");
            incoming.classList.add("front");
            [front, incoming] = [incoming, front];
        }
        front.classList.remove("filling");
        incoming.classList.remove("filling");
        animation = null;
    }

    function draw(now) {
        const a = animation;
        if (now < a.last) {
            if (a.forward) requestAnimationFrame(draw);
            else finish();
            return;
        }
        const delta = (now - a.last) / a.duration;
        a.last = now;
        a.progress = clamp(a.progress + (a.forward ? delta : -delta));
        const t = a.progress;

        // Accelerate out of the pause. Keep the letters distinct until the final rush.
        const zoom = t * t * t;
        const centre = ease(t * t);
        const stroke = 300 * ease(clamp((t - .65) / .35));
        stamp(mix(a.x, a.w / 2, centre), mix(a.y, a.h / 2, centre),
            mix(a.start, a.cover, zoom), stroke);

        if (t === (a.forward ? 1 : 0)) finish();
        else requestAnimationFrame(draw);
    }

    function revealAt(clientX, clientY) {
        const showWhite = toggle.getAttribute("aria-pressed") !== "true";
        for (const button of [toggle, promptButton]) button.setAttribute("aria-pressed", showWhite);
        if (animation) {
            animation.forward = !animation.forward;
            return;
        }

        hide();
        const point = cardPosition(clientX, clientY);
        const { width: w, height: h } = point;
        const start = stampWidth(point);
        animation = {
            w, h, x: point.x, y: point.y,
            start, cover: Math.max(w, h * 963 / 738) * 1.12,
            progress: 0, forward: true, last: performance.now() + holdMs,
            duration: reduced.matches ? 390 : 650
        };
        stamp(animation.x, animation.y, start, 0);
        incoming.classList.add("filling");
        requestAnimationFrame(draw);
    }

    window.addEventListener("resize", hide);
    window.addEventListener("scroll", hide, { passive: true });

    const noHover = window.matchMedia("(hover: none)");

    function isTouch(event) {
        return event.pointerType === "touch" || (event.pointerType !== "mouse" && noHover.matches);
    }

    function track(event) {
        if (!event.isPrimary || isTouch(event)) return;
        showAt(event.clientX, event.clientY);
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
        revealAt();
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
