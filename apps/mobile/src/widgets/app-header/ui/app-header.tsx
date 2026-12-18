import { usePathname, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Drawer, DrawerItem, MenuButton, useThemedStyles } from '@rotininha/ui-mobile';
import { childMenu } from '../model/menu.ts';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  /**
   * `hero`: faixa alta da tela inicial, com o título grande.
   * `compact`: uma linha só, para as demais telas.
   */
  variant?: 'hero' | 'compact';
  /** Conteúdo à direita do botão de menu (ex.: o saldo de sementes). */
  trailing?: ReactNode;
}

/** Cabeçalho padrão do app da criança, com o menu hambúrguer e a gaveta de navegação (protótipo MeuDia). */
export function AppHeader({ title, subtitle, variant = 'hero', trailing }: AppHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const menuButton = <MenuButton expanded={menuOpen} onPress={() => setMenuOpen(true)} />;
  const topPadding = { paddingTop: insets.top + styles.band.paddingTop };

  return (
    <>
      {variant === 'hero' ? (
        <View style={[styles.band, topPadding]}>
          <View style={styles.row}>
            {menuButton}
            {trailing}
          </View>
          <View>
            <Text accessibilityRole="header" style={styles.heroTitle}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
      ) : (
        <View style={[styles.band, styles.compact, topPadding]}>
          {menuButton}
          <Text accessibilityRole="header" style={styles.compactTitle} numberOfLines={1}>
            {title}
          </Text>
          {trailing}
        </View>
      )}

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        accessibilityLabel="Menu"
        brand={<Text style={styles.brand}>rotininha</Text>}
      >
        {childMenu.map(({ label, href }) => (
          <DrawerItem
            key={label}
            label={label}
            current={href === pathname}
            comingSoon={!href}
            onPress={() => {
              setMenuOpen(false);
              if (href && href !== pathname) router.navigate(href);
            }}
          />
        ))}
      </Drawer>
    </>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    band: {
      gap: t.spacing['space-3'],
      paddingTop: t.spacing['space-4'],
      paddingHorizontal: t.spacing['space-4'],
      paddingBottom: t.spacing['space-5'],
      marginBottom: t.spacing['space-4'],
      backgroundColor: t.colors['manha-soft'],
      borderBottomLeftRadius: t.radius['radius-xl'],
      borderBottomRightRadius: t.radius['radius-xl'],
    },
    compact: { flexDirection: 'row', alignItems: 'center', paddingBottom: t.spacing['space-4'], marginBottom: t.spacing['space-3'] },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing['space-3'] },
    heroTitle: { ...t.text.display, color: t.colors.ink },
    compactTitle: { ...t.text['title-2'], flex: 1, color: t.colors.ink },
    subtitle: { ...t.text.label, marginTop: t.spacing['space-1'], color: t.colors['manha-ink'] },
    brand: { ...t.text['title-2'], color: t.colors.primary },
  });
}
