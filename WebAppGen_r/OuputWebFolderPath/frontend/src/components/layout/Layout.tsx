import React from 'react';
import { Box, Typography } from '@mui/material';

interface LayoutProps {
    // Add props here
}

export const Layout: React.FC<LayoutProps> = () => {
    return (
        <Box>
            <Typography variant="h6">Layout</Typography>
            {/* Add component content */}
        </Box>
    );
};

export default Layout;
