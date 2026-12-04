import { Box, Grid, Paper } from "@mui/material";
import logo from "../assets/images/logo/shubh-avsar-logo.png";
import "../assets/CSS/CustomerAuth.css";

export default function CustomerAuthLayout({ children }) {
  return (
    <Box className="emsLogin__page">
      <Grid container className="emsLogin__container">
        <Grid size={{ xs: 12, md: 6 }} className="emsLogin__left">
          <img
            src={logo}
            alt="Shubh Avsar Navratri"
            className="emsLogin__logo"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} className="emsLogin__right">
          <Paper elevation={0} className="emsLogin__card">
            {children}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
