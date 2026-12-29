(function () {
  var copyButton = document.querySelector('[data-copy-email]');
  var status = document.querySelector('.email-status');

  if (copyButton) {
    copyButton.addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText('mohnishsrikanth@gmail.com');
        if (status) status.textContent = 'Copied';
      } catch (error) {
        window.location.href = 'mailto:mohnishsrikanth@gmail.com';
        if (status) status.textContent = 'Opening mail';
      }

      window.setTimeout(function () {
        if (status) status.textContent = '';
      }, 2200);
    });
  }

  var topButton = document.querySelector('.page-top');
  if (topButton) {
    var updateTopButton = function () {
      topButton.classList.toggle('is-visible', window.scrollY > 500);
    };

    window.addEventListener('scroll', updateTopButton, { passive: true });
    updateTopButton();
    topButton.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
