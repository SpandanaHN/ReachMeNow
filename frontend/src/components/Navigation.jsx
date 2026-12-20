import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import BrandMark from './BrandMark';

export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { user, signOut } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 100);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled
        ? 'bg-white/95 dark:bg-dark-bg/90 backdrop-blur-md border-b border-gray-200 dark:border-dark-border shadow-sm'
        : 'bg-white/10 dark:bg-black/10 backdrop-blur-md border-b border-white/15 dark:border-white/10'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">

          {/* Logo */}
          <div className="flex flex-col shrink-0">
            <BrandMark size="md" tone={isScrolled ? 'dark' : 'light'} />
            <span className={`text-[8px] sm:text-[10px] tracking-wider uppercase hidden sm:block mt-1 ml-[18px] transition-colors duration-300 ${isScrolled ? 'text-gray dark:text-text-secondary' : 'text-white/80 drop-shadow'}`}>BE REACHABLE. INSTANTLY.</span>
          </div>

          {/* Desktop Navigation - Centered */}
          <div className="hidden lg:flex items-center justify-center flex-1">
            <ul className="flex items-center gap-6 xl:gap-8">
              <li><a href="#how-it-works" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>How it works</a></li>
              <li><a href="#features" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>Features</a></li>
              <li><Link to="/pricing" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>Pricing</Link></li>
              <li><Link to="/templates" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>Templates</Link></li>
              <li><a href="#examples" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>Examples</a></li>
            </ul>
          </div>

          {/* Auth Button */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="hidden lg:flex items-center gap-3">
                <Link to="/dashboard" className={`font-medium text-sm transition-colors duration-300 ${isScrolled ? 'text-dark dark:text-text-primary hover:text-terracotta dark:hover:text-terracotta' : 'text-white/90 hover:text-terracotta drop-shadow'}`}>
                  Dashboard
                </Link>
                <button
                  onClick={signOut}
                  className="bg-terracotta hover:bg-terracotta-light text-white px-4 sm:px-5 py-2 rounded-full font-medium text-sm transition-all duration-300 shadow-lg"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link to="/login" className="hidden lg:inline-block bg-terracotta hover:bg-terracotta-light text-white px-4 sm:px-5 py-2 rounded-full font-medium text-sm transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5">
                Log in
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              className="lg:hidden flex flex-col justify-center items-center w-10 h-10 gap-1.5 cursor-pointer z-50 relative"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Toggle menu"
            >
              <span className={`w-5 h-0.5 rounded-full transition-all duration-300 ease-out ${isScrolled ? 'bg-dark dark:bg-text-primary' : 'bg-white shadow'} ${isMenuOpen ? 'rotate-45 translate-y-1' : ''}`}></span>
              <span className={`w-5 h-0.5 rounded-full transition-all duration-300 ease-out ${isScrolled ? 'bg-dark dark:bg-text-primary' : 'bg-white shadow'} ${isMenuOpen ? 'opacity-0' : ''}`}></span>
              <span className={`w-5 h-0.5 rounded-full transition-all duration-300 ease-out ${isScrolled ? 'bg-dark dark:bg-text-primary' : 'bg-white shadow'} ${isMenuOpen ? '-rotate-45 -translate-y-1' : ''}`}></span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <div
        className={`lg:hidden fixed inset-0 top-14 sm:top-16 bg-dark/95 backdrop-blur-lg transition-all duration-300 ease-out ${
          isMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        style={{ height: 'calc(100vh - 3.5rem)' }}
      >
        <div className="flex flex-col items-center justify-center h-full gap-6 px-6">
          <a
            href="#how-it-works"
            className="text-white font-medium text-lg hover:text-terracotta transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            How it works
          </a>
          <a
            href="#features"
            className="text-white font-medium text-lg hover:text-terracotta transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Features
          </a>
          <Link
            to="/pricing"
            className="text-white font-medium text-lg hover:text-terracotta transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Pricing
          </Link>
          <Link
            to="/templates"
            className="text-white font-medium text-lg hover:text-terracotta transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Templates
          </Link>
          <a
            href="#examples"
            className="text-white font-medium text-lg hover:text-terracotta transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            Examples
          </a>
          <div className="w-full max-w-xs pt-4">
            {user ? (
              <>
                <Link to="/dashboard" className="block w-full text-center bg-terracotta text-white px-8 py-3 rounded-full font-semibold mb-3" onClick={() => setIsMenuOpen(false)}>Dashboard</Link>
                <button onClick={() => { signOut(); setIsMenuOpen(false); }} className="block w-full text-center bg-white/10 text-white px-8 py-3 rounded-full font-semibold">Sign out</button>
              </>
            ) : (
              <Link to="/login" className="block w-full text-center bg-terracotta text-white px-8 py-3 rounded-full font-semibold" onClick={() => setIsMenuOpen(false)}>Log in</Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
