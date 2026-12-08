(function () {
    if (window.__frontdeskLoaded) return; // pasted twice? only load once
    window.__frontdeskLoaded = true;
  
    var script = document.currentScript;
    var origin = new URL(script.src).origin; // works on localhost and Vercel
    var color = script.getAttribute("data-color") || "#2563EB";
    var business = script.getAttribute("data-business"); // which business's assistant to load
    if (!business) {
      console.error("FrontDesk AI: add data-business=\"your-slug\" to the widget script tag.");
      return;
    }
  
    var CHAT_ICON =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    var CLOSE_ICON =
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  
    var button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Chat with us");
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = CHAT_ICON;
    Object.assign(button.style, {
      position: "fixed", right: "20px", bottom: "20px", width: "56px", height: "56px",
      borderRadius: "50%", border: "none", background: color, color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
      boxShadow: "0 6px 16px rgba(15,23,42,.2)", zIndex: "2147483647",
    });
  
    var frame = null;
  
    function sizeFrame() {
      var small = window.innerWidth < 480;
      Object.assign(frame.style, small
        ? { top: "0", right: "0", width: "100vw", height: "calc(100dvh - 88px)", borderRadius: "0" }
        : { top: "auto", right: "20px", bottom: "88px", width: "370px", height: "560px",
            maxHeight: "calc(100dvh - 108px)", borderRadius: "16px" });
    }
  
    function open() {
      if (!frame) {
        // Created on first click, so the chat costs nothing until someone uses it
        frame = document.createElement("iframe");
        frame.src = origin + "/embed/" + encodeURIComponent(business) + "?color=" + encodeURIComponent(color);
        frame.title = "Chat with us";
        Object.assign(frame.style, {
          position: "fixed", border: "none", background: "transparent",
          boxShadow: "0 12px 32px rgba(15,23,42,.18)", zIndex: "2147483647",
        });
        document.body.appendChild(frame);
        window.addEventListener("resize", sizeFrame);
      }
      sizeFrame();
      frame.style.display = "block";
      button.innerHTML = CLOSE_ICON;
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-label", "Close chat");
    }
  
    function close() {
      frame.style.display = "none";
      button.innerHTML = CHAT_ICON;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Chat with us");
    }
  
    button.addEventListener("click", function () {
      frame && frame.style.display !== "none" ? close() : open();
    });
    document.body.appendChild(button);
  })();