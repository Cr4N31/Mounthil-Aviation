import Hero from "../components/home/Hero";
import News from "../components/home/News";
import WhyChoose from "../components/home/WhyChoose";
import About from "../components/home/About";
import Contact from "../components/home/Contact";
import Fleet from "../components/home/Fleet";

function Home() {
  return (
    <main>
      <Hero />
      <Fleet />
      <News />
      <WhyChoose />
      <Contact />
    </main>
  );
}
export default Home;
