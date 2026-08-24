import React from 'react';
import {
  IconHome, IconPackage, IconCheckbox, IconStar, IconLayout2, IconPuzzle, IconGift, IconLifebuoy, IconHeart,
  IconAlertTriangle, IconArrowLeft, IconBell, IconBrandFacebook, IconBrandTwitter, IconCalendar, IconCheck, IconChecks,
  IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp, IconCloudUpload, IconCurrencyDollar,
  IconGitCommit, IconMail, IconMessageCircle, IconMoon, IconPalette, IconPhone, IconPlus, IconRotate,
  IconSelector, IconSettings, IconShoppingCart, IconSun, IconTrash, IconTrendingDown, IconTrendingUp, IconUser,
  IconHelp, IconCopy, IconDownload, IconVideo, IconShieldCheck, IconMap, IconCloud, IconInfoCircle, IconFolder, IconCircleCheck,
  IconPlayerStop, IconFocusCentered, IconX, IconEye, IconEyeOff, IconAlertCircle,
  IconRefresh, IconPlayerPlay, IconPlayerPause, IconServerOff,
  IconCpu, IconStack2, IconActivity, IconDeviceDesktopAnalytics, IconServer, IconWifiOff, IconTerminal2,
  IconFocus2, IconCircleDashed, IconCircle, IconClock,
  IconArrowDown
} from '@tabler/icons-react';

interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'stroke'> {
  name: string;
  className?: string;
  size?: string | number;
  stroke?: number;
}

// Manually mapping icons used in the template to avoid `import * as Icons` which freezes Turbopack
const IconRegistry: Record<string, React.ElementType> = {
  IconHome, IconPackage, IconCheckbox, IconStar, IconLayout2, IconPuzzle, IconGift, IconLifebuoy, IconHeart,
  IconAlertTriangle, IconArrowLeft, IconBell, IconBrandFacebook, IconBrandTwitter, IconCalendar, IconCheck, IconChecks,
  IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp, IconCloudUpload, IconCurrencyDollar,
  IconGitCommit, IconMail, IconMessageCircle, IconMoon, IconPalette, IconPhone, IconPlus, IconRotate,
  IconSelector, IconSettings, IconShoppingCart, IconSun, IconTrash, IconTrendingDown, IconTrendingUp, IconUser,
  IconHelp, IconCopy, IconDownload, IconVideo, IconShieldCheck, IconMap, IconCloud, IconInfoCircle, IconFolder, IconCircleCheck,
  IconPlayerStop, IconFocusCentered, IconX, IconEye, IconEyeOff, IconAlertCircle,
  IconRefresh, IconPlayerPlay, IconPlayerPause, IconServerOff,
  IconCpu, IconStack2, IconActivity, IconDeviceDesktopAnalytics, IconServer, IconWifiOff, IconTerminal2,
  IconFocus2, IconCircleDashed, IconCircle, IconClock, IconArrowDown
};

export const Icon: React.FC<IconProps> = ({ name, className = 'icon', size, stroke = 2, ...props }) => {
  // Convert dhtx-icon-name (kebab-case) to IconPascalCase
  const pascalCaseName = 'Icon' + name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

  // Lookup the icon in the explicit registry
  const IconComponent = IconRegistry[pascalCaseName];

  if (!IconComponent) {
    // If you need more icons, add them to the IconRegistry above
    const Fallback = IconHelp;
    return <Fallback className={className} size={size} stroke={stroke} {...props} />;
  }

  return <IconComponent className={className} size={size} stroke={stroke} {...props} />;
};

export default Icon;
