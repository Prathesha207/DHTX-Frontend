import React from 'react';
import * as Icons from '@tabler/icons-react';

interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'stroke'> {
  name: string;
  className?: string;
  size?: string | number;
  stroke?: number;
}

interface TablerIconComponentProps {
  className?: string;
  size?: string | number;
  stroke?: number;
}

export const Icon: React.FC<IconProps> = ({ name, className = 'icon', size, stroke = 2, ...props }) => {
  // Convert tabler-icon-name (kebab-case) to IconPascalCase
  const pascalCaseName = 'Icon' + name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

  // Lookup the icon in the imported list
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<TablerIconComponentProps>>)[pascalCaseName];

  if (!IconComponent) {
    // Return a fallback question mark icon or similar if the icon is not found
    const Fallback = Icons.IconHelp;
    return <Fallback className={className} size={size} stroke={stroke} {...props} />;
  }

  return <IconComponent className={className} size={size} stroke={stroke} {...props} />;
};

export default Icon;
