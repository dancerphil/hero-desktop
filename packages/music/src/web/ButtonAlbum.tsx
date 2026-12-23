import { ActionIcon } from '@mantine/core';
import { IconDisc } from '@tabler/icons-react';

interface ButtonAlbumProps {
    disabled?: boolean;
    onClick: () => void;
}

export const ButtonAlbum = ({ disabled = false, onClick }: ButtonAlbumProps) => (
    <ActionIcon variant="subtle" size="md" color="gray" disabled={disabled} onClick={onClick}>
        <IconDisc size={16} />
    </ActionIcon>
);
