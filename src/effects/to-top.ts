// The button that takes you back to the top. It comes when the first screen is behind you, or at the end of a short page.
import { SmoothScroll } from './smooth-scroll';

const button = document.querySelector<HTMLButtonElement>('[data-to-top]');
if (button) {
  const look = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    const on = scrollY > innerHeight || (scrollY > 200 && scrollY > end - 80);
    button.inert = !on;
    button.classList.toggle('is-shown', on);
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();
  button.addEventListener('click', (e) => {
    SmoothScroll.glideToTop();
    // From the keyboard, the next press of Tab should start at the top as well.
    if (!e.detail) document.querySelector<HTMLElement>('[data-head] a')?.focus({ preventScroll: true });
  });
}
