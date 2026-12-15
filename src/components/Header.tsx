"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { whatsappLink } from "@/lib/store";
import { useCart } from "@/lib/cart";
import { LogoMark } from "./LogoMark";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

const links = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/catalogo?categoria=grau", label: "Óculos de grau" },
  { href: "/catalogo?categoria=sol", label: "Óculos de sol" },
  { href: "/lentes", label: "Guia de lentes" },
  { href: "/duvidas", label: "Dúvidas" },
  { href: "/#loja", label: "A loja" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { items } = useCart();
  const count = items.length;

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={styles.header} data-scrolled={scrolled}>
      <div className={`container ${styles.shell}`}>
      <div className={styles.bar}>
        {/*
          Vidro líquido (biblioteca em public/vendor/liquid-glass, MIT). Fica num
          elemento vazio atrás do conteúdo: a biblioteca injeta as camadas dela aqui
          dentro e o React nunca mexe nos filhos nem na classe deste span.
        */}
        <span className={`glass ${styles.glass}`} data-glass-appearance="dark" aria-hidden="true" />
        <Link href="/" className={styles.brand} aria-label="Óticas Olhar Fino, página inicial">
          <LogoMark variant="dark" className={styles.mark} />
          <span className={styles.brandText}>
            <span className={styles.brandSmall}>Óticas</span>
            <span className={styles.brandName}>Olhar Fino</span>
          </span>
        </Link>

        <nav aria-label="Principal" className={styles.desktopNav}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles.navLink}>
              {link.label}
            </Link>
          ))}
        </nav>

        <ThemeToggle className={styles.cart} />

        <Link href="/carrinho" className={styles.cart} aria-label={`Carrinho, ${count} ${count === 1 ? "item" : "itens"}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8z" />
            <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
          </svg>
          {count > 0 && <span className={styles.badge}>{count}</span>}
        </Link>

        <a
          className={`btn btn-primary ${styles.cta}`}
          href={whatsappLink("Olá! Vim pelo site da Olhar Fino e quero tirar uma dúvida.")}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.menuIcon} aria-hidden="true" data-open={open} />
          <span className="visually-hidden">{open ? "Fechar menu" : "Abrir menu"}</span>
        </button>
      </div>

      <nav id="menu-mobile" aria-label="Menu" className={styles.mobileNav} hidden={!open}>
        <div>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles.mobileLink} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          <a
            className="btn btn-primary"
            href={whatsappLink("Olá! Vim pelo site da Olhar Fino e quero tirar uma dúvida.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Falar no WhatsApp
          </a>
        </div>
      </nav>
      </div>
    </header>
  );
}
