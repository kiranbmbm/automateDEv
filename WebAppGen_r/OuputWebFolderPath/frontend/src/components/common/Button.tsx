import React from 'react';
import { Box, Typography } from '@mui/material';

interface ButtonProps {
    // Add props here
}

export const Button: React.FC<ButtonProps> = () => {
    return (
        <Box>
            <Typography variant="h6">Button</Typography>
            {/* Add component content */}
        </Box>
    );
};

export default Button;
