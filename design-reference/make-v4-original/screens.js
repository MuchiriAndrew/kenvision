/* Floating "All screens" menu for reviewing the prototype in Figma Make. */
(function () {
  var groups = [["Public site", [["index.html", "Home"], ["Schedule.html", "Schedule"], ["Intake.html", "Intake detail"], ["Apply.html", "Apply: details"], ["Payment.html", "Payment"], ["Confirmation.html", "Confirmation"], ["Services.html", "Services"], ["Corporate.html", "Corporate training"], ["About.html", "About"], ["Contact.html", "Contact"], ["Policies.html", "Terms, policies & FAQ"], ["Verify.html", "Verify a certificate"], ["Login.html", "Sign in"]]], ["Student portal", [["Portal-Dashboard.html", "Dashboard"], ["Portal-Classes.html", "Classes"], ["Portal-Book.html", "Book"], ["Portal-Book-Expired.html", "Book a class (expired)"], ["Portal-Payments.html", "Payments"], ["Portal-Resources.html", "Resources"], ["Portal-Certificates.html", "Certificates"]]], ["Admin portal", [["Admin-Dashboard.html", "Dashboard"], ["Admin-Dashboard-Staff.html", "Dashboard (office staff)"], ["Admin-Schedule.html", "Schedule"], ["Admin-Intake.html", "Intake bookings"], ["Admin-Payments.html", "Payments"], ["Admin-Cash.html", "Record cash payment"], ["Admin-Students.html", "Students"], ["Admin-Certificates.html", "Certificates"], ["Admin-Staff.html", "Staff & permissions"]]]];
  var here = location.pathname.split('/').pop() || 'index.html';
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'kv-screens-btn'; btn.textContent = 'All screens';
  btn.setAttribute('aria-expanded', 'false');
  var panel = document.createElement('nav');
  panel.className = 'kv-screens'; panel.hidden = true; panel.setAttribute('aria-label', 'All screens');
  groups.forEach(function (g) {
    var h = document.createElement('div'); h.className = 'kv-screens-h'; h.textContent = g[0]; panel.appendChild(h);
    g[1].forEach(function (p) {
      var a = document.createElement('a'); a.href = p[0]; a.textContent = p[1];
      if (p[0] === here) a.setAttribute('aria-current', 'page');
      panel.appendChild(a);
    });
  });
  btn.addEventListener('click', function () {
    panel.hidden = !panel.hidden; btn.setAttribute('aria-expanded', String(!panel.hidden));
  });
  document.body.appendChild(panel); document.body.appendChild(btn);
})();
